"""
Canvas -> Google Calendar sync.

Reads every assignment with a due date from your active Canvas courses and
puts it on a dedicated "Canvas Assignments" Google Calendar, with reminders.

Run it as often as you like: each assignment always maps to the same calendar
event, so running again updates events instead of creating duplicates.

  - Due date changed in Canvas  -> the event moves.
  - You submitted it            -> the title gets a check mark and the
                                   reminders are removed.
  - You deleted the event       -> it stays deleted (use this to dismiss
                                   assignments you don't care about).
  - You just submitted it       -> if "notify_email" is set in config.json,
                                   you get one email saying it's submitted.

Usage:
  python canvas_sync.py             sync now
  python canvas_sync.py --dry-run   show what would change, don't touch Google
"""

import argparse
import base64
import json
import sys
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from pathlib import Path

import requests

HERE = Path(__file__).parent
CONFIG_FILE = HERE / "config.json"
GOOGLE_CLIENT_FILE = HERE / "credentials.json"   # downloaded from Google Cloud
GOOGLE_TOKEN_FILE = HERE / "token.json"          # created after first sign-in
EMAILED_FILE = HERE / "emailed.json"             # submissions already emailed
CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar"
GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send"
EMAIL_SUBJECT_PREFIX = "[Canvas Submitted]"

SUBMITTED_STATES = {"submitted", "graded", "pending_review"}


def load_config():
    if not CONFIG_FILE.exists():
        sys.exit("config.json not found. Copy config.example.json to "
                 "config.json and fill it in (see README).")
    config = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
    config["canvas_url"] = config["canvas_url"].rstrip("/")
    return config


# ------------------------------------------------------------------ Canvas

class Canvas:
    def __init__(self, base_url, token):
        self.base_url = base_url
        self.session = requests.Session()
        self.session.headers["Authorization"] = f"Bearer {token}"

    def get_all(self, path, params=None):
        """GET a Canvas list endpoint, following its page links."""
        url = f"{self.base_url}/api/v1{path}"
        params = {"per_page": 100, **(params or {})}
        items = []
        while url:
            resp = self.session.get(url, params=params, timeout=30)
            if resp.status_code == 401:
                sys.exit("Canvas rejected the access token. Check "
                         "canvas_token in config.json (tokens can expire).")
            resp.raise_for_status()
            items.extend(resp.json())
            url = resp.links.get("next", {}).get("url")
            params = None              # the next-page URL already has them
        return items

    def courses(self):
        courses = self.get_all("/courses", {"enrollment_state": "active"})
        # Courses that haven't started yet come back without a name.
        return [c for c in courses if c.get("name")]

    def assignments(self, course_id):
        try:
            return self.get_all(f"/courses/{course_id}/assignments",
                                {"include[]": "submission"})
        except requests.HTTPError as err:
            # Some courses hide their assignments page; skip those.
            print(f"  (skipping course {course_id}: {err.response.status_code})")
            return []


def is_submitted(assignment):
    sub = assignment.get("submission") or {}
    return (sub.get("workflow_state") in SUBMITTED_STATES
            or bool(sub.get("submitted_at"))
            or bool(sub.get("excused")))


def parse_time(iso):
    return datetime.fromisoformat(iso.replace("Z", "+00:00"))


def collect_assignments(canvas, config):
    now = datetime.now(timezone.utc)
    earliest = now - timedelta(days=config.get("days_back", 7))
    latest = now + timedelta(days=config.get("days_ahead", 120))
    skip = {name.lower() for name in config.get("skip_courses", [])}

    found = []
    for course in canvas.courses():
        name = course.get("course_code") or course["name"]
        if name.lower() in skip or course["name"].lower() in skip:
            continue
        print(f"Reading {course['name']}...")
        for a in canvas.assignments(course["id"]):
            if not a.get("due_at"):
                continue                       # no deadline, nothing to show
            due = parse_time(a["due_at"])
            if earliest <= due <= latest:
                found.append((name, a, due))
    return found


# ------------------------------------------------------------ Google side

def google_credentials(scopes):
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow

    creds = None
    if GOOGLE_TOKEN_FILE.exists():
        creds = Credentials.from_authorized_user_file(str(GOOGLE_TOKEN_FILE))
        if not creds.has_scopes(scopes):
            creds = None               # new permission needed: sign in again
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            if not GOOGLE_CLIENT_FILE.exists():
                sys.exit("credentials.json not found. Follow the Google "
                         "setup steps in the README.")
            flow = InstalledAppFlow.from_client_secrets_file(
                str(GOOGLE_CLIENT_FILE), scopes)
            creds = flow.run_local_server(port=0)   # opens a browser once
        GOOGLE_TOKEN_FILE.write_text(creds.to_json(), encoding="utf-8")
    return creds


def find_or_create_calendar(service, name):
    page = None
    while True:
        result = service.calendarList().list(pageToken=page).execute()
        for cal in result.get("items", []):
            if cal.get("summary") == name:
                return cal["id"]
        page = result.get("nextPageToken")
        if not page:
            break
    tz = service.calendars().get(calendarId="primary").execute()["timeZone"]
    cal = service.calendars().insert(body={"summary": name, "timeZone": tz}).execute()
    print(f"Created Google Calendar '{name}'")
    return cal["id"]


def event_id(course_id, assignment_id):
    # Google event IDs may only use the letters a-v and digits, so a fixed
    # pattern like this gives each assignment one stable event.
    return f"canvas{course_id}a{assignment_id}"


def build_event(course_name, a, due, config):
    done = is_submitted(a)
    points = a.get("points_possible")
    lines = [f"Course: {course_name}"]
    if points:
        lines.append(f"Points: {points:g}")
    lines.append(f"Status: {'Submitted' if done else 'Not submitted'}")
    lines.append(a.get("html_url", ""))

    length = timedelta(minutes=config.get("event_minutes", 30))
    reminders = [] if done else [
        {"method": "popup", "minutes": m}
        for m in config.get("reminder_minutes", [1440, 120])
    ]
    return {
        "summary": f"{'✅ ' if done else ''}{course_name}: {a['name']}",
        "description": "\n".join(lines),
        # The event ends exactly at the deadline.
        "start": {"dateTime": (due - length).isoformat()},
        "end": {"dateTime": due.isoformat()},
        "reminders": {"useDefault": False, "overrides": reminders},
        "transparency": "transparent",    # don't show you as "busy"
    }


def same_event(existing, new):
    def when(e, key):
        return parse_time(e[key]["dateTime"])

    def reminders(e):
        # Google may return reminders in any order, so compare them sorted.
        return sorted((r["method"], r["minutes"])
                      for r in e.get("reminders", {}).get("overrides", []))

    return (existing.get("summary") == new["summary"]
            and existing.get("description") == new["description"]
            and when(existing, "start") == when(new, "start")
            and when(existing, "end") == when(new, "end")
            and reminders(existing) == reminders(new))


def sync(service, calendar_id, assignments, dry_run):
    from googleapiclient.errors import HttpError

    counts = {"added": 0, "updated": 0, "unchanged": 0, "dismissed": 0}
    for course_name, a, due, body in assignments:
        eid = event_id(a["course_id"], a["id"])
        label = body["summary"]
        try:
            existing = service.events().get(calendarId=calendar_id,
                                            eventId=eid).execute()
        except HttpError as err:
            if err.resp.status != 404:
                raise
            existing = None

        if existing is None:
            counts["added"] += 1
            print(f"  + {label}  ({due.astimezone():%a %b %d %I:%M %p})")
            if not dry_run:
                service.events().insert(calendarId=calendar_id,
                                        body={"id": eid, **body}).execute()
        elif existing.get("status") == "cancelled":
            counts["dismissed"] += 1          # you deleted it; respect that
        elif same_event(existing, body):
            counts["unchanged"] += 1
        else:
            counts["updated"] += 1
            print(f"  ~ {label}")
            if not dry_run:
                service.events().patch(calendarId=calendar_id, eventId=eid,
                                       body=body).execute()
    return counts


# ------------------------------------------------- "Submitted" emails

def load_emailed():
    if EMAILED_FILE.exists():
        return json.loads(EMAILED_FILE.read_text(encoding="utf-8"))
    return {}


def newly_submitted(assignments, emailed):
    """Submitted assignments that haven't been emailed about yet."""
    return [(c, a, due) for c, a, due, _ in assignments
            if is_submitted(a)
            and f"{a['course_id']}-{a['id']}" not in emailed]


def email_line(course_name, a, due):
    sub = a.get("submission") or {}
    when = sub.get("submitted_at")
    when = f"{parse_time(when).astimezone():%a %b %d %I:%M %p}" if when else "unknown"
    return "\n".join([
        f"Course: {course_name}",
        f"Assignment: {a['name']}",
        f"Due: {due.astimezone():%a %b %d %I:%M %p}",
        f"Submitted: {when}",
        a.get("html_url", ""),
    ])


def build_email(to, items):
    if len(items) == 1:
        course_name, a, _ = items[0]
        subject = f"{EMAIL_SUBJECT_PREFIX} {course_name}: {a['name']}"
    else:
        subject = f"{EMAIL_SUBJECT_PREFIX} {len(items)} assignments submitted"
    intro = ("This assignment is submitted on Canvas. No need to work on it."
             if len(items) == 1 else
             "These assignments are submitted on Canvas. No need to work on them.")
    msg = EmailMessage()
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(intro + "\n\n" + "\n\n".join(email_line(*i) for i in items))
    return msg


def send_submitted_email(gmail, to, items):
    msg = build_email(to, items)
    raw = base64.urlsafe_b64encode(msg.as_bytes()).decode()
    gmail.users().messages().send(userId="me", body={"raw": raw}).execute()
    emailed = load_emailed()
    for _, a, _ in items:
        emailed[f"{a['course_id']}-{a['id']}"] = (a.get("submission") or {}).get("submitted_at")
    EMAILED_FILE.write_text(json.dumps(emailed, indent=2), encoding="utf-8")
    print(f"Emailed {to}: {msg['Subject']}")


def main():
    parser = argparse.ArgumentParser(description="Sync Canvas assignments to Google Calendar.")
    parser.add_argument("--dry-run", action="store_true",
                        help="list assignments without changing your calendar")
    args = parser.parse_args()
    # The Windows console can't show emoji in titles; print "?" instead of crashing.
    if sys.stdout:                     # None when run in the background
        sys.stdout.reconfigure(errors="replace")

    config = load_config()
    canvas = Canvas(config["canvas_url"], config["canvas_token"])
    found = collect_assignments(canvas, config)
    found.sort(key=lambda item: item[2])
    prepared = [(c, a, due, build_event(c, a, due, config)) for c, a, due in found]
    print(f"\nFound {len(prepared)} assignments with due dates.")

    notify_email = config.get("notify_email", "").strip()
    to_email = newly_submitted(prepared, load_emailed()) if notify_email else []

    if args.dry_run:
        for _, a, due, body in prepared:
            print(f"  {due.astimezone():%a %b %d %I:%M %p}  {body['summary']}")
        for course_name, a, _ in to_email:
            print(f"  would email: submitted {course_name}: {a['name']}")
        print("\nDry run: Google Calendar was not changed and no email was sent.")
        return

    from googleapiclient.discovery import build
    scopes = [CALENDAR_SCOPE] + ([GMAIL_SEND_SCOPE] if notify_email else [])
    creds = google_credentials(scopes)
    service = build("calendar", "v3", credentials=creds, cache_discovery=False)
    calendar_id = find_or_create_calendar(
        service, config.get("calendar_name", "Canvas Assignments"))
    counts = sync(service, calendar_id, prepared, dry_run=False)
    print("\nDone: {added} added, {updated} updated, {unchanged} unchanged, "
          "{dismissed} you deleted.".format(**counts))

    if to_email:
        gmail = build("gmail", "v1", credentials=creds, cache_discovery=False)
        try:
            send_submitted_email(gmail, notify_email, to_email)
        except Exception as err:       # keep the calendar sync working
            print(f"Could not send the 'submitted' email (will retry next run): {err}")


if __name__ == "__main__":
    main()
