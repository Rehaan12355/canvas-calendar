# Claude Hub

A simple website for finding Claude plugins, skills and connectors (MCP servers).
Click **Add to Claude** and the install command is copied for you. Paste it and you're done.

## Run it

No install or build needed. Just open `index.html` in your browser.

## Add a new item

Open `catalog.js`, copy one of the entries, and change the name, description and commands.

## Why does it copy instead of installing directly?

Browsers are not allowed to type into your terminal (that would be a big security risk).
So the site does the next best thing: one click copies the exact command, and tells you where to paste it.
