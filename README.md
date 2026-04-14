# Media Server Web Client

A simple vanilla JS client for the media server API.

## Features
- Authentication using API key.
- API key stored in a cookie.
- Browse files and folders.
- Download or stream files.

## How to use
Serve this folder using any web server.
Example:
`python3 -m http.server 8000`

Make sure the API server is running (usually on port 6567).
If you're running on localhost, the client will try to connect to `http://localhost:6567`.
If you're running on a server, it'll use relative paths.
