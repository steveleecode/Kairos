# Smart Calendar — Local Server + Chrome Extension

This project includes a small Express server that uses Google Calendar API and a Chrome extension to interact with it.

Quick start
- Fill your Google OAuth credentials in `.env` (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, SESSION_SECRET). Use `.env.example` to start.
- Install dependencies: `npm install`
- Start the server: `npm run dev`
- Load the extension: open `chrome://extensions`, enable Developer mode, Load unpacked -> choose `extension/` folder
- Click the extension popup and `Sign in` to authenticate; once authorized, you can create repeated events using the popup form.

Notes
- This is a development setup — tokens are passed via query string for convenience.
- Server now exposes a `GET /create` endpoint that accepts query arguments and an optional `?token` parameter so the extension can pass OAuth tokens.
