# Canvas → Google Calendar

Puts every Canvas assignment with a due date onto a dedicated **Canvas
Assignments** Google Calendar, with reminders a day before and two hours
before, so no deadline sneaks up on me.

- Runs again safely: each assignment always maps to the same event, so there
  are no duplicates.
- If a teacher moves a due date, the event moves too.
- Once I submit something, its title gets a ✅ and the reminders turn off.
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

## Settings (`config.json`)

| Setting | Meaning |
|---|---|
| `calendar_name` | Name of the Google Calendar to create/use |
| `reminder_minutes` | Pop-up reminders before each deadline (1440 = 1 day) |
| `event_minutes` | Length of the calendar block that ends at the deadline |
| `days_back` / `days_ahead` | Which due dates to sync, relative to today |
| `skip_courses` | Course names or codes to ignore, e.g. `["HOMEROOM"]` |

## Privacy

`config.json` (Canvas token), `credentials.json` and `token.json` (Google sign-in)
are secrets. They are listed in `.gitignore` so they never get committed.
