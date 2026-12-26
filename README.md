<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/bibilili-logo-white.svg">
    <img alt="Bibilili" src="assets/bibilili-logo.svg" width="128">
  </picture>
</div>
<br>

Bibilili is a Chrome and Firefox extension for Bilibili watch pages. It
rearranges the page so comments sit to the right of the player and video lists
sit in a dock below it.

![Bibilili on a Bilibili watch page](assets/screenshot.png)

## Features

- Comments scroll in their own pane beside the player, with the video
  description and tags above them.
- The bottom dock shows one video list at a time: parts, collection, and
  recommendations from the page, plus favorites, watch later, and history when
  signed in to Bilibili.
- The browse panel opens the selected list as a full grid with search and
  filters, and can also search Bilibili videos.
- Like, coin, favorite, share, watch-later, and optional Local Cache actions
  for the current video stay within reach in the dock.
- The layout follows Bilibili's light and dark themes. Extension labels are
  available in English, Simplified Chinese, and Traditional Chinese.
- The logo button turns the layout off and restores the original page.

Bibilili runs on `www.bilibili.com/video/*` and `www.bilibili.com/list/watchlater`.
Playback, comments, and links remain Bilibili's own controls.

## Install from source

1. Clone this repository.
2. Chrome: open `chrome://extensions`, enable Developer mode, choose
   **Load unpacked**, and select the repository directory.
3. Firefox: open `about:debugging#/runtime/this-firefox`, choose
   **Load Temporary Add-on**, and select `manifest.json`. Grant the extension
   site access for `bilibili.com` if Firefox asks.
4. Open or refresh a Bilibili video page.

## Local Cache (optional)

Bibilili can pair with a local loopback companion service (`bibilili-cache`) to
cache watch videos, subtitles, and covers locally via `yt-dlp` and `ffmpeg`.

Install `bibilili-cache` using any of the following options:

- **GitHub Releases**: download the archive for your platform from
  [Releases](https://github.com/LighghtEeloo/bibilili/releases), then register
  and start the background service:

  ```sh
  bibilili-cache install
  ```

  Use `bibilili-cache status`, `bibilili-cache token`, or
  `bibilili-cache uninstall` to inspect, print the pairing token, or remove the
  service while keeping your cached videos and data directory.
- **Homebrew**: `brew install LighghtEeloo/tap/bibilili-cache && brew services start bibilili-cache`
- **Nix**: `nix run github:LighghtEeloo/bibilili` (bundles `yt-dlp` and `ffmpeg` on `PATH`), or import `homeModules.default` (or `homeManagerModules.default`) and set `services.bibilili-cache.enable = true`
- **From source**: `cargo run --manifest-path bibilili-cache/Cargo.toml`

`bibilili-cache` listens on `127.0.0.1:47123` by default and prints its pairing
token (`install` also copies the token to the clipboard when available). Local
Cache is off by default: enable **Local cache** in **Settings → Features**
(visible in Fully fledged and Advanced Settings) to grant optional loopback
(`http://127.0.0.1/*`) permission, then paste the token in **Settings → Cache**
to pair. Idle watch pages make no local-cache requests.

For signed-in downloads, choose **Browser profile** in **Settings → Cache**.
The extension preselects the current browser when recognized. Choose a profile
from the standard Chrome, Edge, Brave, Vivaldi, or Firefox locations, then choose **Apply**.
On macOS, the paired service can identify the browser making the request even if
it reports another brand. You can always select the browser yourself.
**Automatic** lets yt-dlp pick a profile, which may differ from your current one.
**Enter manually** accepts other supported sources such as `whale:Default`.
For Opera, enter `opera` alone because yt-dlp selects the profile automatically.

## Privacy

Bibilili sends requests only to Bilibili and, when Local Cache is used, the
loopback `bibilili-cache` service on your machine. See [PRIVACY.md](PRIVACY.md).

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md) for local checks, packaging, and store
releases, and [DESIGN.md](DESIGN.md) for the product and architecture design.
For agent-assisted work, start with the [workflow](AGENTS.md) and
[project rules](AGENTS.local.md).

## License

Released under the MIT License. See [LICENSE](LICENSE).
