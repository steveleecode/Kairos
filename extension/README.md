Smart Calendar Chrome Extension

How to use
- Start the server: `npm run dev`
- Load the extension in Chrome: Open `chrome://extensions`, enable Developer mode, click "Load unpacked" and choose `extension/` folder.
- Open the extension popup and click "Sign in". A new tab will open; sign in and allow calendar access. The extension will capture the authentication token automatically and close the tab. 
- Fill out the event recurrence form and click "Create Events" — this will call `GET /create` with parameters and the token.

Notes
- This is a development setup and not suited for production — tokens are passed via URL for convenience.
