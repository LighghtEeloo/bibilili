# Vivaldi cache login support

- Status: completed
- Started: 2026-12-26

## Scope and decisions

Support Vivaldi in the browser picker and scan its standard directories on macOS, Windows and Linux.
Vivaldi can mask its brand. On macOS the authenticated profile endpoint matches the client side of this loopback
connection with lsof and returns an optional browser ID. The extension keeps saved and pending choices.
Other platforms rely on browser-reported hints or explicit selection. No permissions changed.

## Verification

Commits 64ee3a6 and 3355ac8. Clippy, 50 Rust tests, release build and make validate (611 tests) passed.
A temporary headless Vivaldi 8.3 connection matched vivaldi using the production detector.
Homebrew now launches the 3355ac8 build on port 47123. Pairing and login were preserved.
The service found one local Vivaldi profile. The prior 3f12b05 launch configuration was retained.
The user needs to reload the extension and page. No live Bilibili downloads or cookie reads were tested.
