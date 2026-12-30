# Diagnose empty browser profile discovery

- Status: completed
- Started: 2026-12-26

## Scope

Distinguish service access, app location and profile discovery. No system permissions, installed binaries or browser data were modified.

## Evidence

The paired 3f12b05 service on port 47123 was ready, with the expected HOME and an empty HTTP 200 profile list.
At 04:27:58 local time the kernel reported AppProtection denials for the service on Chrome Local State and the Brave root.
TCC attributed access denials to the running service (PID 2260). This does not prove a Chrome directory enumeration denial.
Chrome and Firefox were installed in /Applications. Spotlight did not list Edge or Brave.
Both Chrome processes were headless with temporary custom data roots. Firefox was not running.
The three profile fixture tests passed. See bibilili-cache/src/profiles.rs for metadata fallback and silent directory I/O errors.

## Limits

The service discards directory errors, so the existence and accessibility of regular Chrome and Firefox profiles remain unverified.
A follow-up could distinguish missing, denied, and filtered directories with non-sensitive per-browser diagnostics.
