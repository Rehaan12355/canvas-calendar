# Privacy Policy: Canvas Calendar Sync

_Last updated: October 10, 2026_

Canvas Calendar Sync is a personal tool that runs on the user's own computer.
It copies assignment due dates from the user's Canvas account to the user's own
Google Calendar.

## What data it accesses

- **Canvas:** the user's active courses and their assignments (names, due
  dates, points, links, and whether the user has submitted them).
- **Google Calendar:** it creates a calendar named "Canvas Assignments" and
  adds, updates, and reads events on that calendar. It also reads the user's
  primary calendar time zone so the new calendar uses the same one.
- **Gmail (optional):** only if the user sets `notify_email`, it sends an
  email from the user's own account to that address when an assignment is
  submitted. It can only send; it cannot read the user's email.

## How the data is used

The data is used only to create and update assignment events on the user's
own Google Calendar, and optionally to email the user when an assignment is
submitted.

## Where the data is stored

Everything runs locally. The Canvas access token and Google sign-in token are
saved only in files on the user's computer. No data is sent to the developer
or to any server other than Canvas and Google themselves.

## Sharing

No data is sold or shared with anyone.

## Removing access

- Delete the "Canvas Assignments" calendar in Google Calendar to remove the events.
- Revoke Google access at <https://myaccount.google.com/permissions>.
- Delete the access token in Canvas under **Account → Settings → Approved Integrations**.

## Contact

Open an issue on this project's GitHub page.
