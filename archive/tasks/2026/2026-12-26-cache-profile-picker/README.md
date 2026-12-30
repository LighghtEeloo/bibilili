# Local Cache browser profile picker

- Started: 2026-12-26
- Status: completed

## Goal and acceptance

Select standard Chrome, Edge, Brave and Firefox profiles in Cache settings, with manual fallback,
existing login serialization, three locales, and regression coverage.

## Result

Service commit fc9638a exposes authenticated GET /api/v1/browser-profiles. Only names and directory identifiers are returned.
Extension commit 3f12b05 queries on demand, isolates profile names in a closed shadow tree and preserves manual values.
Profile enumeration does not test login. Both components need to be updated to use the picker.

## Verification

make validate passed (598 tests). Cargo build, Clippy with warnings denied and 49 Rust tests passed.
An in-memory authenticated HTTP request found all four browsers in a temporary macOS home.
The new discovery module passes rustfmt. The full crate has pre-existing formatting differences.
The user took over live browser verification. No installed service was changed.
