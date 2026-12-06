# Canvas → Google Calendar

Puts every Canvas assignment with a due date onto a dedicated **Canvas
Assignments** Google Calendar, with reminders a day before and two hours
before, so no deadline sneaks up on me.

- Runs again safely: each assignment always maps to the same event, so there
  are no duplicates.
- If a teacher moves a due date, the event moves too.
- Once I submit something, its title gets a ✅ and the reminders turn off.
- It can also email me "submitted" for each assignment I turn in, so an AI
  assistant reading my inbox knows what's already done.
- If I delete an event, it stays deleted (handy for optional assignments).
- Everything goes on its own calendar, so it can be hidden, recolored, or
  deleted without touching my other events.

## Setup

### 1. Install

```
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy config.example.json config.json
```

### 2. Canvas access token

1. In Canvas, open **Account → Settings**.
2. Under **Approved Integrations**, click **+ New Access Token**, give it a name,
   and copy the token.
3. In `config.json`, paste it into `canvas_token`. Set `canvas_url` to the
   address you use for Canvas, e.g. `https://myschool.instructure.com`.

Check it works (this only reads Canvas):

```
python canvas_sync.py --dry-run
```

### 3. Google Calendar access (one time)

1. Go to <https://console.cloud.google.com/> and create a project
   (any name, e.g. "canvas-calendar").
2. **APIs & Services → Library**: search for **Google Calendar API** and enable it.
3. **APIs & Services → OAuth consent screen**: choose **External**, fill in the
   app name and your email, and add yourself as a **test user**.
4. On the same screen, click **Publish app** so it is "In production".
   Otherwise Google signs you out every 7 days and the automatic sync stops.
   Because the app is unverified, Google will show a warning when you sign in.
   That's expected for a personal app: click **Advanced → Go to (app name)**.
5. **APIs & Services → Credentials → Create credentials → OAuth client ID**,
   type **Desktop app**. Download the JSON and save it in this folder as
   `credentials.json`.

Then run:

```
python canvas_sync.py
```

A browser opens once to sign in to Google. After that it remembers you.

### 4. Run it automatically

To sync every hour in the background (Windows Task Scheduler), run this from
the project folder:

```
schtasks /create /tn "Canvas Calendar Sync" /sc hourly /tr "\"%CD%\.venv\Scripts\pythonw.exe\" \"%CD%\canvas_sync.py\""
```

To remove it: `schtasks /delete /tn "Canvas Calendar Sync"`.

### 5. "Submitted" emails (optional)

When an assignment changes to submitted in Canvas, the next sync sends you an
email like this:

> **[Canvas Submitted] ENG 101: Essay 2**
> This assignment is submitted on Canvas. No need to work on it.
> Course, assignment, due date, time you submitted, link

Every email starts with `[Canvas Submitted]`, so an assistant (or you) can
search for that to see everything you've turned in.

1. In Google Cloud, **APIs & Services → Library**: search for **Gmail API**
   and enable it (same project as before).
2. In `config.json`, set `notify_email` to the address the emails should go
   to, e.g. `"notify_email": "you@example.com"`.
3. Run `python canvas_sync.py` once by hand. A browser opens to sign in to
   Google again, this time also allowing it to **send email**. The email is
   sent from your Google account.

Good to know:
- The email arrives at the next sync, not the instant you click Submit. With
  the hourly task that's within an hour. To check more often, use
  `/sc minute /mo 15` instead of `/sc hourly` in step 4.
- The first run sends one email listing everything you've already submitted
  (within `days_back`), then one email per new submission after that.
- Each assignment is emailed only once. The list of emailed ones is kept in
  `emailed.json`; delete that file to start over.
- Leave `notify_email` empty (`""`) to turn emails off.

## Settings (`config.json`)

| Setting | Meaning |
|---|---|
| `calendar_name` | Name of the Google Calendar to create/use |
| `reminder_minutes` | Pop-up reminders before each deadline (1440 = 1 day) |
| `event_minutes` | Length of the calendar block that ends at the deadline |
| `days_back` / `days_ahead` | Which due dates to sync, relative to today |
| `skip_courses` | Course names or codes to ignore, e.g. `["HOMEROOM"]` |
| `notify_email` | Where to send "submitted" emails; empty turns them off |

## Privacy

`config.json` (Canvas token), `credentials.json` and `token.json` (Google sign-in)
are secrets. They are listed in `.gitignore` so they never get committed.
