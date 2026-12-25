# Kairo 0.3 · Desktop and Chromium preview

Extract the whole x64 desktop archive. Open Kairo.exe on Windows or ./Kairo on Linux. Keep the supporting folders together. Both distributions are unsigned. Use an ordinary desktop account with Chromium sandbox support. Never disable sandboxing to bypass a launch error.

For Chromium unpack extension.zip and select Load unpacked at chrome://extensions in developer mode. Click the toolbar action or try Alt+Shift+K. Managed browsers may disable this. The extension opens in a tab.

## Everyday use
- Desk searches local tools first. Arrow keys choose a result. Enter opens it. Choose Ask explicitly for AI.
- Ctrl+K opens the global palette. Alt+J toggles Scratchpad. Alt+P pins the desktop window.
- Notes saves each edit locally. Use the first line as a title. Search filters the note list. Recovery retains only the most recent deletion. Erase everything removes recovery data too.
- Settings exports notes and scratchpad JSON. Import adds copies, including a nonempty scratchpad as a note. Older Echo backups with a notes array can supply notes. Other settings, conversations and credentials are not restored. Keep a separate copy before upgrading. Local storage has a size limit.

## Privacy and compatibility
The desktop app and extension use separate profiles. Provider connections use session storage. Old saved credentials from earlier builds can remain on disk until cleared. Maps, online models, speech and web search may transmit inputs to services. Local endpoints require compatible server configuration. Use trusted endpoints only. Chat availability depends on provider support. No model is bundled. Browser and sensor permissions vary. Money, Freight and PDF groups are hidden. Device tools may require mobile hardware.

## Development
Use Node 24, npm ci, then npm start. Run node_modules/.bin/electron . --verify-kairo for the isolated desktop smoke test. For extension tests install Playwright 1.56.1, install its Chromium browser and run node extension-test.cjs. Run python build.py linux or python build.py win32 to assemble a portable ZIP from checksum-verified Electron files. Release artifacts include the runtime licences.

Tools register via E.reg in app/js/core.js. In app/js/tools.js add a unique ID and a render function before startup, for example

    T('sample','Sample','Show local time','ti-clock','Time', el => {
      el.textContent = new Date().toLocaleTimeString()
    })

Use textContent for user input and release timers via E.cur.cleanup where applicable. Bundled code executes with access to local data. Never load untrusted plugins.

## Author

Kairo is made by [Shahal806](https://github.com/Shahal806). Copyright (c) 2026 Shahal806.

The libraries in `app/vendor` belong to their own authors and keep their own licences: JSZip, Leaflet, marked, PDF.js, DOMPurify, QR Code Generator, SheetJS and Tabler Icons.
