# Browser library review

- Status: completed
- Started: 2026-12-26

## Scope and result

Assess existing open-source implementations for browser brand and profile discovery. No dependency changes.
[slicc-browsers](https://github.com/ai-ecoverse/slicc-browsers) provides Chromium catalog data in Rust.
[Browsers](https://github.com/Browsers-software/browsers) has a registry and profile parsers for Chromium and Firefox families.
[netsock](https://github.com/shellrow/netsock) provides socket ownership, subject to process visibility.
Keep existing client mapping and yt-dlp allowlist separate. browser-discovery collapses Chromium brands.

## Verification

Reviewed published source, docs and license metadata. No build or runtime integration was attempted.
