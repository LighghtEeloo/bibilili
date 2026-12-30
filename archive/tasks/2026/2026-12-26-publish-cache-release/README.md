# Bibilili 0.1.21 and bibilili-cache 0.1.2

Published 2026-12-26 from `43756d9` on main. The user confirmed both extension store submissions.
The cache version commit is `c22da47`. The annotated `cache-v0.1.2` tag points to the same release commit as main.

## Delivery

- [GitHub Release](https://github.com/LighghtEeloo/bibilili/releases/tag/cache-v0.1.2) is public. All five
  downloaded archives passed SHA-256 verification. The [Homebrew tap](https://github.com/LighghtEeloo/homebrew-tap/commit/1bc930fae14d1e11d78c17ef89f7a3e6ee143b50)
  matches the release and checksums. Winget and AUR were outside this release workflow.
- [Store submission](https://github.com/LighghtEeloo/bibilili/actions/runs/51933687278) succeeded for 0.1.21.
  Chrome returned PENDING_REVIEW. AMO accepted a listed submission and its public listing still showed 0.1.20
  at verification. Store approval is external. The local cache launch configuration was left unchanged.

## Verification

Clippy, 53 Rust tests, the release build, 611 extension tests and both ZIP checks passed. Both remote
validation runs passed including Nix on Ubuntu and macOS. Chrome for Testing 153 and Firefox 162.0.2 loaded
the store packages on a public video with isolated profiles. Playback advanced, comments appeared on the right,
cards were shown and closing recommendations survived a DOM mutation. No clickable end recommendation appeared.
Firefox auto-updated from 162.0.1 during startup. The successful Firefox run used a separate app copy.
