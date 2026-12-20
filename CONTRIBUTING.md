# Contributing

Bibilili includes a no-build Manifest V3 extension and an optional Rust cache service.
Use Make for extension checks and packaging, Cargo for the service, and Nix for the flake.

## Node

Use `fnm` with the repository version file:

```sh
fnm install
fnm use
node --version
```

For automatic switching, configure the shell that runs local commands:

```sh
eval "$(fnm env --use-on-cd --shell zsh)"
```

The expected Node version is read from `.node-version`. The repository does not
vendor a Node binary or install runtime dependencies.

## Local Checks

### Browser extension

Run the lightweight checks before packaging or committing content-script,
stylesheet, manifest, or asset changes:

```sh
make validate
```

This checks JavaScript syntax, runs the Node tests, parses `manifest.json` and
the locale catalogs, and verifies that the required logo assets are present.
The Makefile also exposes `validate-js`, `validate-tests`, `validate-json`, and
`validate-assets` when a narrower check is useful.

### Browser behavior

Behavior changes require live checks against Bilibili’s DOM.
Load the checkout as an unpacked extension in `chrome://extensions` or select its `manifest.json`
as a temporary add-on in Firefox at `about:debugging`. After each change, reload the extension,
refresh the watch page, and follow `make manual-checklist` in each affected browser.

### Local Cache service

Run the same lint and test commands as CI from the repository root in a subshell.

```sh
(
  cd bibilili-cache &&
  cargo clippy --locked --all-targets -- -D warnings &&
  cargo test --locked
)
```

For changes to the extension–service contract, also run `make validate` and test the affected
browser action against the local service. Check how the UI handles an unavailable service.

### Nix packaging

For flake changes, follow the Linux and macOS checks in the [validation workflow](.github/workflows/validate.yml).

```sh
nix flake check --no-write-lock-file
nix build --no-write-lock-file .#bibilili-cache
./result/bin/bibilili-cache --help
nix run --no-write-lock-file . -- --help
```

## Versioning

Update the version in `manifest.json` with `make bump-major`, `make bump-minor`,
or `make bump-patch`. Major bumps reset minor and patch to zero; minor bumps
reset patch to zero. Each command requires a clean Git working tree and index,
including no untracked files, then commits the version change as `repo: publish`.
Run the selected bump command before packaging a release.

## Packaging

Build the browser-specific upload archives from the manifest version:

```sh
make package
```

The Chrome package is written to `dist/bibilili-chrome-<version>.zip` with
Firefox-only manifest keys removed. The Firefox package is written to
`dist/bibilili-firefox-<version>.zip` with Gecko signing metadata retained.
Inspect or verify them with:

```sh
make inspect-package
make test-package
```

`dist/` is ignored by git. Keep packaged zip files local unless a release
process explicitly asks for an artifact.

Remove local package artifacts with:

```sh
make clean
```

## Store releases

Open **Actions → Publish browser extensions → Run workflow**. Select `main`
for a store submission, or select any ref for a package-only check. The target
options are `package` (default), `chrome`, `firefox`, and `both`. Every run
uses `make test-package` and attaches both ZIPs as a workflow artifact. A
package-only run does not read store credentials or contact either store.

Before submitting, run the manual browser checklist for behavior changes.
Use the manifest version from the selected commit. For a new store version,
run the appropriate version bump (for example, `make bump-patch`) and push the
commit to `main` before starting the workflow. Use a version greater than the
latest submission in each target store.

### Chrome Web Store setup

1. Use an existing listing. If the item is new, upload its first ZIP and
   complete its listing and privacy information in the [Developer Dashboard](https://chrome.google.com/webstore/devconsole/).
2. Enable the Chrome Web Store API in Google Cloud, create a dedicated service
   account, and add its email to the publisher's Developer Dashboard account
   settings. Create a JSON key for that account. The developer account must
   have two-step verification enabled. See the [official service account guide](https://developer.chrome.com/docs/webstore/service-accounts).
3. In GitHub **Settings → Environments**, create `chrome-web-store` and set
   its deployment branch policy to allow only `main`. Add the following
   environment settings.

   | Kind | Name | Value |
   | --- | --- | --- |
   | Secret | `CWS_SERVICE_ACCOUNT_JSON` | Full service account JSON key |
   | Variable | `CWS_PUBLISHER_ID` | ID from **Publisher → Settings** in the Chrome dashboard |
   | Variable | `CWS_EXTENSION_ID` | 32-character item ID from the listing's **Package** tab |

The workflow uploads through the [Chrome Web Store API v2](https://developer.chrome.com/docs/webstore/using-api)
and requests normal review. An approved update is published automatically using
its existing visibility settings.

### Firefox Add-ons setup

1. Use the existing AMO listing matching the manifest's Gecko ID. The listing
   must already have a name, summary, categories, and a license from a previous
   listed version. Complete missing listing details in the [Developer Hub](https://addons.mozilla.org/developers/).
2. Generate an [AMO API key and secret](https://addons.mozilla.org/developers/addon/api/key/)
   as a developer with access to the listing.
3. In GitHub **Settings → Environments**, create `firefox-add-ons` and set
   its deployment branch policy to allow only `main`. Create the environment
   secrets `AMO_JWT_ISSUER` (API key) and `AMO_JWT_SECRET` (API secret).

The workflow uploads to the `listed` channel through the [AMO v5 API](https://mozilla.github.io/addons-server/topics/api/addons.html#version-create),
waits for automated ZIP validation, and creates a version for signing and publication.

### Checking the result

The store jobs report separately. A successful submission may still be in
review or awaiting signing. Confirm the final status in each developer
dashboard. If one store fails, rerun its failed job from the original workflow
run to reuse the same ZIPs. Check the dashboard first if the API reports a
submission or an upload already in progress. If a Chrome upload succeeded but
the publication request failed, check the draft version in the dashboard and
submit that draft there if a retry cannot re-upload it. Do not cancel a pending
submission or overwrite a draft without verifying its version.

## Local Cache service releases

`.github/workflows/release-cache.yml` builds compact static `bibilili-cache`
binaries for macOS (`aarch64`, `x86_64`), Windows (`x86_64`), and Linux musl
(`x86_64`, `aarch64` on native ARM runners), generates `SHA256SUMS.txt`,
publishes a GitHub Release, and renders all package-manager manifests with
`scripts/render-cache-manifests.mjs`.

- **Version matching**: the release tag (`cache-vX.Y.Z`) must match
  `package.version` in `bibilili-cache/Cargo.toml`.
- **Triggers**: push a tag matching `cache-v*` (for example, `cache-v0.1.0`),
  or run **Actions → Release bibilili-cache → Run workflow** with `tag` and
  `target` (`all`, `release-only`, `homebrew`, `winget`, or `aur`). Tag pushes
  and `all` publish the GitHub Release and Homebrew tap update; `winget` and
  `aur` remain opt-in `workflow_dispatch` targets until configured. Running a
  single downstream target reuses `SHA256SUMS.txt` from the existing GitHub
  Release without rebuilding or replacing release binaries.
- **Manifest preview**: every run uploads the rendered Homebrew, Winget, and
  AUR files as the `bibilili-cache-manifests-<version>` workflow artifact so
  you can inspect them before configuring publishing secrets.

### Platform publishing setup

Each downstream publish job checks for its repository secret and skips cleanly
when unset.

| Secret | Downstream target | Required permissions |
| --- | --- | --- |
| `HOMEBREW_TAP_TOKEN` | `LighghtEeloo/homebrew-tap` (`Formula/bibilili-cache.rb`) | Fine-grained PAT scoped to `LighghtEeloo/homebrew-tap` with **Contents: Read and write** |
| `WINGET_GITHUB_TOKEN` | `microsoft/winget-pkgs` (`LighghtEeloo.BibililiCache`) | Classic PAT with `public_repo` scope (required to fork/sync and open PRs on `microsoft/winget-pkgs`) |
| `AUR_SSH_PRIVATE_KEY` | `aur.archlinux.org/bibilili-cache-bin.git` (`PKGBUILD`, `.SRCINFO`, `bibilili-cache.service`) | ED25519 SSH private key whose public key is registered on the AUR maintainer account |

Setup checklist per platform:

1. **Homebrew Tap**: create a public `LighghtEeloo/homebrew-tap` repository
   with an initial default branch, generate a fine-grained PAT limited to that
   repository with **Contents: Read and write**, and store it as
   `HOMEBREW_TAP_TOKEN`.
2. **Winget**: create a classic PAT with `public_repo` scope and store it as
   `WINGET_GITHUB_TOKEN`. The workflow forks or syncs `microsoft/winget-pkgs`
   under the token owner's account, pushes `bibilili-cache-<version>`, and opens
   or updates the pull request for both the initial submission and later
   updates.
3. **Arch AUR**: register an account on [aur.archlinux.org](https://aur.archlinux.org/),
   generate a dedicated ED25519 key pair, add the public key to the AUR account
   profile, and store the private key as `AUR_SSH_PRIVATE_KEY`.
4. **Nix Flake**: no secret or push step is required. Users consume `flake.nix`
   directly from this repository via `packages.default`, `apps.default`,
   `overlays.default`, and `homeManagerModules.default`.
