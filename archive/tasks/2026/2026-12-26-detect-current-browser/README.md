# Current browser default for cache login

- Status: completed
- Started: 2026-12-26

## Scope and result

Commit f81b7c7 preselects the recognized browser, keeps all four choices available and uses a bare browser ID for Automatic.
Saved profile specifications and manual edits take precedence over detection. No service or permission changes.

## Verification

make validate passed 606 tests. Browser identification and empty profile responses were simulated.
No live browser or cookie access checks. Automatic delegates to yt-dlp and cannot ensure a specific profile or OS access.
