# Media Server Web Client

A vanilla JS client for the media server API.

## Features
- API key authentication, stored in a cookie (30-day expiry, `SameSite=Strict; Secure`).
- Browse directories and navigate via URL hash (deep-linkable paths and viewers, browser back/forward works).
- In-browser playback for video, audio, and images; download link for other types.
- Logout clears the cookie.

## How it's served
This folder is mounted by the media server itself at `/ui` (see the parent project). All requests use same-origin relative paths (`API_BASE_URL = ''`), so no CORS or host configuration is needed — just open `https://<server>:6567/ui/`.

## Files
- `index.html` — markup and auth modal.
- `app.js` — routing, directory listing, media viewer.
- `auth.js` — API key cookie management, auth modal, login/logout.
- `style.css` — styles.
