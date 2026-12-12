# Claude Hub

A simple website for finding Claude plugins, skills and connectors (MCP servers).
Click **Add to Claude** and the install command is copied for you. Paste it and you're done.

## Run it

No install or build needed. Just open `index.html` in your browser.

Or run a tiny local server (needed for the copy button in some browsers):

```
cd claude-hub
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Put it online

The workflow in `.github/workflows/claude-hub-pages.yml` publishes this folder to GitHub Pages
every time `main` changes. One-time setup: in the repo, go to **Settings > Pages** and set
**Source** to **GitHub Actions**. The site will be at
`https://rehaan12355.github.io/canvas-calendar/`.

## Add a new item

Open `catalog.js`, copy one of the entries, and change the name, description and commands.

## Why does it copy instead of installing directly?

Browsers are not allowed to type into your terminal (that would be a big security risk).
So the site does the next best thing: one click copies the exact command, and tells you where to paste it.
