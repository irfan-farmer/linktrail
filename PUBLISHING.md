# Publishing LinkTrail

How to ship LinkTrail to users and push updates. The build is already
per-browser: `npm run build` produces `dist/chrome` and `dist/firefox`.

## 0. Before every release

1. Bump the version **first**, so the build carries it. Store uploads are
   rejected unless it is strictly higher than the live one:
   - `manifest.json` → `"version"`
   - `npm version <version> --no-git-tag-version` (`package.json` and lockfile)

   Versions are dot-separated integers, e.g. `1.1.0` → `1.2.0` (features) or
   `1.1.1` (fixes).
2. Add the release to [CHANGELOG.md](CHANGELOG.md).
3. Test and build:

   ```bash
   npm test          # lint + unit tests
   npm run test:e2e  # builds dist/, then tests it in a real browser
   ```

   CI runs both on every push; don't release from a red build.
4. Run `npm run store-images` and look over the images in `store/`; the popup
   screenshots show the version.

## 1. Zip the build

Stores want a zip whose **`manifest.json` sits at the root** (zip the folder's
*contents*, not the folder itself).

- **Windows (PowerShell):**
  ```powershell
  Compress-Archive -Path dist/chrome/* -DestinationPath linktrail-chrome.zip -Force
  Compress-Archive -Path dist/firefox/* -DestinationPath linktrail-firefox.zip -Force
  ```
- **macOS / Linux:**
  ```bash
  (cd dist/chrome && zip -r ../../linktrail-chrome.zip .)
  (cd dist/firefox && zip -r ../../linktrail-firefox.zip .)
  ```

## 2. First-time submission per store

| Store | Cost | What to upload | Notes |
|---|---|---|---|
| **Chrome Web Store** | $5 one-time dev fee | `linktrail-chrome.zip` | Also installable by Edge/Brave/Opera/Vivaldi users. |
| **Microsoft Edge Add-ons** | free | `linktrail-chrome.zip` | Same package as Chrome. |
| **Firefox Add-ons (AMO)** | free | `linktrail-firefox.zip` | **Choose the permanent add-on id first — see TODO below.** |
| **Safari** | $99/yr Apple Developer | convert first | `xcrun safari-web-extension-converter dist/chrome` (macOS + Xcode), then ship via App Store. Optional. |

Recommended first launch: **Chrome Web Store + Edge Add-ons** (covers most
users for ~$5). Add Firefox once you have chosen an add-on id and tested it, and Safari only on
demand.

### Listing essentials (all stores)
Everything to paste into the store forms (description, permission
justifications, privacy answers) is in [store/listing.md](store/listing.md),
and the images are in [store/](store/).

- **Privacy disclosure:** declare **Web history**. Chrome Web Store policy
  requires disclosing data an extension handles *even when it is only stored
  locally*, so "does not collect user data" would be inaccurate and risks
  rejection. Link `PRIVACY.md` as the privacy policy.
- **Contact email is public.** The address on your developer account is shown on
  the listing. Use a dedicated address, not a personal or work one.

## 3. Shipping an update later

The store model is **bump version → upload → browsers auto-update everyone**.
Users never reinstall.

1. Make your changes.
2. Bump the version, test, and build (step 0).
3. Zip (step 1) and upload the new package to each store; submit for review.
4. Installed copies auto-update within a few hours. No user action needed.

### Gotchas
- **Adding a new permission disables the extension until the user re-approves
  it.** Minimize/batch permission additions.
- **Migrations:** users keep their existing `storage.local` across updates. If a
  release changes the stored data's shape, read old data and upgrade it in code —
  never assume a clean slate.
- Each store reviews independently, so live versions can briefly differ across
  stores. That's normal.

## TODO before publishing to Firefox

1. **Choose the add-on id.** `scripts/build.cjs` pins a placeholder,
   `linktrail@local`, in `browser_specific_settings.gecko.id`. It only has to look
   like an email address (`name@something`); you don't need to own a domain or a
   mailbox. It is **permanent once published to AMO**, so settle it before the
   first submission.
2. **Test the build in Firefox.** The end-to-end suite covers Chromium only. Load
   `dist/firefox` through `about:debugging` and check recording, search, delete,
   pause, export, and settings.
3. Run `npx web-ext lint -s dist/firefox`.

The Chrome/Edge path needs none of this.
