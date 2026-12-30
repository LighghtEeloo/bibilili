# Switch the cache service to 0255658

Completed 2026-12-26. Homebrew Services and the user launch agent `sh.brew.bibilili-cache` now run the
release executable for commit `0255658` on `127.0.0.1:47123`. The custom plist changes only the binary path.

## Verification

Checked the authenticated status and jobs immediately before restart. Zero active jobs and two completed
jobs before and after. The listening executable matched the release SHA-256. Homebrew reported the service
registered and started. The original token authenticated after restart and both token and config stayed
byte-identical. The cache was writable, yt-dlp and ffmpeg were available, and readiness was `ready`.
The profile endpoint rejected anonymous requests with 401. Authenticated requests returned 200 with the
same one Vivaldi profile before and after. No video downloads or login checks were initiated.

## Rollback

The prior executable and launch configuration remain unchanged. When idle, restore them with

```sh
brew services restart bibilili-cache --file="$HOME/Library/Application Support/BibililiCache/builds/3355ac8/sh.brew.bibilili-cache.plist"
```

Use `0255658` in the same command to select the new build again.
