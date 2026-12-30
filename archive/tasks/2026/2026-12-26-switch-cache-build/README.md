# Local cache build switch

- Status: completed
- Started: 2026-12-26

## Scope and result

Switched the user Homebrew launch agent sh.brew.bibilili-cache to the optimized build of 3f12b05.
The original Homebrew 0.1.1 keg remains unchanged. Use the custom service file to keep the override.

```sh
brew services restart bibilili-cache --file="$HOME/Library/Application Support/BibililiCache/builds/3f12b05/sh.brew.bibilili-cache.plist"
```

A normal brew services restart bibilili-cache restores the packaged service.

## Verification

The running executable matched the release build. The original token and config were unchanged.
Status was ready on port 47123 with zero active jobs. The authenticated browser-profiles endpoint
changed from 404 to 200 but returned an empty list. The macOS directory probe reported Operation not
permitted for all four standard roots, including outside the workspace sandbox. No privacy settings were changed.
