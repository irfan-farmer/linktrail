# Changelog

All notable changes to LinkTrail. Versions follow the extension's
`manifest.json` version.

## 1.4.1

### Security and privacy
- **"Delete all data" and resuming from a pause stored full addresses.** To skip
  tabs that were still open, 1.4.0 kept their raw addresses, including query
  strings (which can hold login tokens) and excluded sites. Only short hashes are
  kept now, and addresses stored by 1.4.0 are erased on update.

### Fixed
- After a delete or a pause, a page that only changed its own `?query` or
  `#fragment` was treated as a new visit and saved again.
- The popup said addresses are saved without query strings even when full
  addresses were turned on. It now describes your actual settings.
- Firefox: the settings page is declared in a way that works before Firefox 126,
  and the manifest includes Mozilla's data-collection declaration.

### Changed
- Descriptions no longer promise *every* link: pages left within about two
  seconds may not be saved.
- The end-to-end tests shut the browser down reliably with current Edge.
- Release steps bump the version before building, and `npm run store-images`
  generates the store images.
- Updated development dependencies with known vulnerabilities.

## 1.4.0

### Fixed
- **Deleted links came back.** After "Delete all data", every tab that was still
  open was saved again on the next check, so the "old" links reappeared and were
  exported again. Tabs open at the time of a delete are now skipped until you
  navigate in them.
- **Pause leaked pages.** Pages opened while recording was paused were saved as
  soon as recording resumed. Tabs open when you resume are now skipped the same
  way, so nothing from the paused period is saved.
- **Saving settings could undo a pause.** The options page wrote back every field,
  including a stale "Recording" value, re-enabling recording that had been paused
  from the popup. It now saves only the fields you changed and updates itself
  live when settings change elsewhere.
- **Recording could stop silently.** If the periodic alarm was lost or replaced it
  was never recreated. The worker now checks it every time it starts and after
  every alarm.
- Running out of storage space now keeps evicting the oldest links until the save
  fits, instead of giving up after one attempt.

### Changed
- **Storage is bucketed.** Links are spread over 256 storage entries by a hash of
  their address, so each save rewrites only a small fraction of the history. At
  50,000 saved links a periodic check now takes about 10 ms of work instead of
  about 3.7 s, and disk writes drop accordingly. Data from 1.3 is migrated
  automatically on update.
- The build updates `dist/` in place instead of deleting it, and reminds you to
  reload an unpacked extension.

### Added
- The popup and settings page show the installed version.
- The popup says when it lists only part of the history ("Showing 50 of N").
- Keyboard support in the popup: results are buttons, Enter in the search box
  opens the top result, and arrow keys move through the list.
- An end-to-end test suite that runs the built extension in a real browser
  (recording, delete, pause, export, settings, quota, migration, performance at
  50,000 links), plus ESLint and a GitHub Actions CI pipeline.

## 1.3.0
- Renamed TabJournal to LinkTrail; data under the old storage keys is migrated.

## 1.2.0
- One record per link instead of full tab snapshots; private windows never
  recorded; deletes serialized with saves; settings validated; excluded sites and
  privacy settings applied to already-saved data.

## 1.1.0
- Fixed export under Manifest V3; serialized writes; search-and-reopen popup;
  options page; per-browser builds.
