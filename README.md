# Media Server Web Client

A vanilla JS client for the media server API.

## Features
- API key authentication, stored in a cookie (30-day expiry, `SameSite=Strict; Secure`).
- Browse directories and navigate via URL hash (deep-linkable paths and viewers, browser back/forward works).
- In-browser playback for video, audio, and images; download link for other types.
- Left/Right arrow keys seek the playing media back/forward 10 seconds.
- Logout clears the cookie.

## Viewer
Opening a file switches the page into viewer mode (`body.viewing`): the header is hidden, the
whole window goes black and the layout is locked to the viewport height, so media and its control
bar always fit without scrolling. Browser back (or the back gesture) returns to the list, where the
header and Logout button come back — the viewer has no chrome of its own.

Media is centered and fits the window edge-to-edge on whichever axis binds, letterboxed or
pillarboxed on the other, and is never scaled up past the source's native size. Video sits in a
`.media-stage` element sized by CSS `min()` over three constraints — window width, window height ×
aspect ratio, native size — using `--ar`/`--nw`/`--nh` custom properties that `app.js` sets from the
video's metadata. Because the stage box is exactly the picture, the browser's own control bar
lands on the bottom edge of the image rather than in a black bar.

Video also gets its filename superimposed over the top-left of the picture, on one line truncated
with an ellipsis, covering the top 20% of the video box. No API reports whether the browser's
control bar is showing, so the title mirrors it: pointer activity or a play/pause brings it up,
idling hides it after 3s, and moving the pointer off the video hides it immediately during
playback. A paused video keeps its control bar up indefinitely, but the title still fades after 5s.
The overlay is `pointer-events: none`, so clicks pass through to the video.

Left and Right arrow keys seek the current video or audio back and forward 10 seconds, clamped to
the clip. One jump per press — auto-repeat is ignored, so holding the key does not scrub. The keys
are ignored while typing and while the auth modal is open, and any modifier press passes straight
through, so Alt+Left (Cmd+Left on macOS) remains browser back. The browser's own control bar seeks
on arrows by its own step whenever the media element has focus, so the handler suppresses that to
avoid seeking twice.

Known limitation: the native fullscreen button fullscreens the `<video>` element itself, so the
title overlay is not painted in fullscreen.

## How it's served
This folder is mounted by the media server itself at `/ui` (see the parent project). All requests use same-origin relative paths, so no CORS or host configuration is needed — just open `https://<server>:6567/ui/`.

## Files
- `index.html` — markup and auth modal.
- `app.js` — routing, directory listing, media viewer, title overlay behaviour, keyboard seeking.
- `auth.js` — API key cookie management, auth modal, login/logout.
- `style.css` — styles, including the viewer-mode layout and stage sizing.
