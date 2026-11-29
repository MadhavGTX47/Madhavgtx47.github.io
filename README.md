# Travel Dashboards

- `index.html` — the current trip. Its data is encrypted; the page asks for a passphrase and decrypts in the browser.
- `data/trip.enc.json` — the encrypted trip data (AES-256-GCM, key from PBKDF2-SHA256). The website and the phone app both read this file.
- `tools/encrypt.mjs` — encrypts the local, uncommitted `data-src/trip.json` into `data/trip.enc.json`.
- `tools/setpass.mjs` — sets the passphrase locally without showing it.
- `tools/serve.mjs` — local preview server.
- `sw.js`, `manifest.webmanifest`, `icon.svg` — offline support and home-screen install.
- `mexicocity.html`, `hawaii.html` — earlier trips.

To update the trip: edit `data-src/trip.json`, run `node tools/encrypt.mjs`, commit and push.
The plaintext data and the passphrase file are gitignored and must never be committed.
