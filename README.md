# Travel Dashboards

- `index.html` — the current trip (India 2026). Its data is encrypted; the page asks for a passphrase and decrypts in the browser.
- `data/trip.enc.json` — the encrypted trip data (AES-256-GCM, key from PBKDF2-SHA256). The website and the phone app both read this file.
- `tools/encrypt.mjs` — encrypts the local, uncommitted `data-src/trip.json` into `data/trip.enc.json`.
- `tools/setpass.mjs` — sets the passphrase locally without showing it.
- `tools/serve.mjs` — local preview server.
- `sw.js`, `manifest.webmanifest`, `icon.svg` — offline support and home-screen install.
- `seoul.html` (reads `data/seoul.enc.json`, same passphrase), `mexicocity.html`, `hawaii.html` — earlier trips.

## Per-trip settings

`index.html` is reusable. The only per-trip lines in the file are three meta tags at the top: `trip-id` (storage key prefix, e.g. `india26`), `trip-name` and `trip-seal`, plus the lock-screen and crest seal text and the theme colours, scene and sounds.
Everything else comes from `meta` in the trip data, each with a Seoul default when missing: `city`, `country`, `tz`, `utc` (e.g. `+05:30`), `lang`, `speech`, `language`, `currency` (`code`, `symbol`, `unit`, `sample`), `maps` (`naver` or `google`), `precip`, `links` (`[[label, url]]`), `pageTitles`, `driverAsk`, `alphabet` (Hangul tab), `shopTools` (Korea size guide and tax refund), `context` and `askChips` (Ask Claude), `bounds` (map filter `[south, west, north, east]`), `themeDays` (`{ "goa": ["2026-12-18", "2026-12-21"] }` switches to the Goa theme on those dates, in the trip time zone).

To archive a trip: copy `data/trip.enc.json` to `data/<trip>.enc.json` and `index.html` to `<trip>.html`, and point that copy's `DATA_URL` at the new data file.

To update the trip: edit `data-src/trip.json`, run `node tools/encrypt.mjs`, commit and push.
The plaintext data and the passphrase file are gitignored and must never be committed.

## Working from a fresh checkout (another computer or a cloud session)

The plaintext trip data is not in this repository. To change the itinerary, bookings or notes:

1. Provide the passphrase as the `TRIP_PASSPHRASE` environment variable (never write it into a tracked file, a commit message or a log).
2. `node tools/encrypt.mjs --decrypt` rebuilds `data-src/trip.json` from `data/trip.enc.json`.
3. Edit `data-src/trip.json`, then `node tools/encrypt.mjs` and `node tools/encrypt.mjs --check`.
4. Bump the cache name in `sw.js` (`trips-vNN`) on every push, or phones keep the old copy.
5. Before committing, confirm `git status` shows only `data/trip.enc.json`, `index.html`, `sw.js` or tools: never `data-src/` or `.trip-passphrase`. Booking references and personal details belong only inside the encrypted data.

Changes to the app itself (`index.html`: layout, styling, behaviour) need no passphrase. The app is one file with inline CSS and JavaScript; it targets a Galaxy Z Fold (about 475 px wide closed). Only the `main` branch is used and GitHub Pages serves it directly.

## The India page is open

By the owner's choice, `index.html` opens without asking for a passphrase. Its data is encrypted with the public key in the `trip-key` meta tag (`india-2026-open-page`), so anyone with the link can read it. Encrypt `data-src/trip.json` with `TRIP_PASSPHRASE=india-2026-open-page`: not with the private passphrase, which still protects `seoul.html` and the older trips. Because the page is public, `data-src/trip.json` must hold no booking references, card digits or full names. To lock a future trip again, remove the `trip-key` tag and encrypt with the private passphrase.
