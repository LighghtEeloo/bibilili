# Cache browser catalog integration

Completed 2026-12-26 in `0255658`. The goal was to replace per-brand paths and process mappings while
preserving Firefox discovery and checking downloader support independently.

## Result

The service loads slicc-browsers 1.85.2 once and shares stable Chromium entries between the profile scanner
and the macOS loopback client matcher. Scope stays aligned with the picker. Firefox retains its own scanner.
Opera accepts automatic selection only. Previously saved invalid profiles remain visible with an error.
No running service, pairing data, browser settings, or extension code changed.

## Verification

- [Catalog policy](../../../../bibilili-cache/src/browsers.rs) and [scanner tests](../../../../bibilili-cache/src/profiles.rs)
  cover the existing five browsers with macOS, Windows and Linux fixtures.
- [HTTP tests](../../../../bibilili-cache/tests/integration.rs) confirm failed validation leaves the current and saved login intact.
- `cargo clippy --locked --all-targets -- -D warnings`, `cargo test --locked` (53 tests),
  `cargo build --release --locked`, and `make validate` (611 tests) passed on macOS.
  Process names and browser profiles were simulated. No live login or download test was performed.
