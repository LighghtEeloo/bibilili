# Browser catalog compatibility check

Completed 2026-12-26 against Bibilili `3355ac8` on macOS. This isolated experiment tested stable desktop
browser IDs, ordinary profile roots, and downloader selection. It made no product or service changes.

## Inputs and method

- [slicc-browsers 1.85.2](https://crates.io/crates/slicc-browsers/1.85.2) shipped the same catalog bytes as
  [daf88e9](https://github.com/ai-ecoverse/slicc-browsers/blob/daf88e9f342fcd6792359d4c23969de912ac0ad4/catalog.json).
  Both default `CATALOG` and typed `catalog()` with `serde` compiled. The default build had no transitive
  dependencies. In a temporary service copy the typed build reused the locked serde and serde_json versions.
  Only the catalog crate was added. It declares Rust 1.88 as its minimum. The test used Rust tooling 1.100.
- Parsed [Browsers b9264c7](https://github.com/Browsers-software/browsers/blob/b9264c7f9fbd293a71b2d760d3e7d6dbff7f56b8/resources/repository/application-repository.toml)
  with Python tomllib. Applied its [platform roots](https://github.com/Browsers-software/browsers/blob/b9264c7f9fbd293a71b2d760d3e7d6dbff7f56b8/src/paths.rs#L53-L84)
  and checked the [Firefox fallback](https://github.com/Browsers-software/browsers/blob/b9264c7f9fbd293a71b2d760d3e7d6dbff7f56b8/src/browser_repository.rs#L195-L227).
  No GUI build or live process attribution was attempted.
- Compared the standard relative directories with the installed yt-dlp 2026.12.12 Python module, varying its
  platform and environment. Only macOS ran natively. Tested both bare and named CLI forms for all ten brands.
  Used a temporary home with two empty SQLite databases per brand, distinct modification times, a guard on
  database paths, and a mock Chromium decryptor. No real browser files, Keychain, login or download were tested.

## Coverage and standard roots

S and B list macOS, Windows and Linux entries in that order. A dash denotes missing catalog data.
macOS paths are under `~/Library/Application Support`. Windows L and R mean `%LOCALAPPDATA%` and `%APPDATA%`.
Linux paths are under `$XDG_CONFIG_HOME` or `~/.config`. Firefox-family roots contain `profiles.ini`.
On macOS and Windows the typical profile directory is one level below `Profiles`.

| Browser | S | B | macOS | Windows | Linux | yt-dlp by brand |
| --- | --- | --- | --- | --- | --- | --- |
| Chrome | MWL | MWL | Google/Chrome | L/Google/Chrome/User Data | google-chrome | Auto and named |
| Edge | MWL | MWL | Microsoft Edge | L/Microsoft/Edge/User Data | microsoft-edge | Auto and named |
| Brave | MWL | M-L | BraveSoftware/Brave-Browser | L/BraveSoftware/Brave-Browser/User Data | BraveSoftware/Brave-Browser | Auto and named |
| Vivaldi | MWL | M-L | Vivaldi | L/Vivaldi/User Data | vivaldi | Auto and named |
| Firefox | --- | MWL | Firefox | R/Mozilla/Firefox | mozilla/firefox | Auto and named |
| Opera | MWL | --- | com.operasoftware.Opera | R/Opera Software/Opera Stable | opera | Auto only |
| Arc | M-- | --- | Arc/User Data | — | — | Unsupported |
| Dia | M-- | --- | Dia/User Data | — | — | Unsupported |
| Zen | --- | MW- | zen | R/zen | — | Unsupported |
| Whale | --- | M-- | Naver/Whale | L/Naver/Naver Whale/User Data | naver-whale | Auto and named |

Both catalogs covered seven distinct brands. All ten overlapping brand/platform roots agreed, as did the
four shared macOS bundle IDs. Whale on Windows and Linux comes from yt-dlp alone. Bundle IDs from S for
Opera, Arc and Dia are `com.operasoftware.Opera`, `company.thebrowser.Browser` and `company.thebrowser.dia`.
B lists `app.zen-browser.zen` and `com.naver.Whale`. These IDs require a separate process-to-app lookup.

## Results and implications

- In a temporary service copy, generated profile directories with metadata under the matrix roots and ran
  `discover_in` for each OS. All three returned exactly Chrome, Edge, Brave, Vivaldi and Firefox, including
  the expected labels. Replaced the four Chromium root arrays with typed S paths in the copy and retained
  the existing Firefox logic. Both runs passed Clippy and 51 tests (50 existing plus one matrix test).
- The picker and macOS client mapping handle the same five. The service allows manual `whale` and `opera`.
  `whale:Default` selected the requested empty database. `opera:Default` passed both parsers but failed at
  load time with `opera does not support profiles`. Bare `opera` selected the newest database.
- Arc, Dia and Zen were rejected as brand IDs. Passing an absolute directory directly to yt-dlp as Chrome
  or Firefox located the fixtures. Chrome still requested its own keyring name for Arc and Dia. The service
  intentionally rejects paths in profile names. These tests establish no support for encrypted data.
- On Linux, Browsers prefers an existing legacy `~/.mozilla/firefox` tree, then XDG. Bibilili scans both
  and deduplicates basenames with XDG first. In two fixtures with the same basename, changing only the
  database modification time switched yt-dlp between roots. It also found the Snap fixture. It searches
  Flatpak and Windows Store paths beyond the service scan. A displayed name cannot guarantee a unique source.

For the current scope, keep a separate capability check for named profiles. Whale is the simplest candidate
for full selection. Opera needs automatic selection only. Neither catalog replaces the entire current scan.
