# Bibilili Privacy Policy

Effective date: December 26, 2026

Bibilili is a browser extension for Bilibili watch pages. It rearranges the Bilibili player, comments, and video lists into a transformed viewing layout.

## Data handled

Bibilili reads content from supported Bilibili pages, including player, comment, title, description, tag, uploader, and video-list elements needed to render the transformed layout.

Bibilili requests data from `https://api.bilibili.com/*` directly from the browser, using the user's existing Bilibili session when the user is signed in:

- account information needed to identify the signed-in account and sign search and homepage recommendation requests;
- the user's favorite folders, watch-later list, and recent video history;
- public video details used to complete video cards;
- Bilibili video search results and homepage recommendations requested in the browse panel.

When the user asks for it, Bibilili changes the user's Bilibili account data through the same APIs: it saves a video to a favorite folder, adds a video to watch later, or removes a video from watch later. Undo and redo in operation history send the matching Bilibili request. Like, coin, and share controls in the dock activate Bilibili's own page controls.

Bibilili reads Bilibili's CSRF cookie to authorize these account changes and reads Bilibili's language markers to choose the interface language. It sets Bilibili's `theme_style` cookie to match the browser's light or dark color scheme.

Local Cache is off by default and requests optional host access to `http://127.0.0.1/*` only when the user turns Local cache on in Settings. When enabled and the user opens Local Cache controls or runs a cache action, Bibilili's background relay sends authenticated requests to the user's local `bibilili-cache` service over loopback (`http://127.0.0.1`). These requests carry watch identities, video titles, uploader names, cache preferences, and entry or job identifiers. When Local Cache is off, Bibilili requests no loopback permission and sends no local-cache requests. Idle watch pages send no cache requests, and Bibilili never reads or sends Bilibili session cookies to the cache service.

When you open Local Cache settings with Browser profile selected or switch to it, the paired service checks standard browser directories and profile metadata. It returns browser identifiers, profile directory names, and display names to the extension. Discovery does not read cookies or verify login. The service saves the selected browser and profile identifier when you apply the setting. The downloader reads cookies locally for downloads.

On macOS, the paired service uses `lsof` to check which process owns the local connection for an authenticated browser profile request. This helps identify browsers that report another brand. Only a supported browser identifier is returned as a hint. Process names, IDs and connection details are not stored.

## Data stored in the browser

Bibilili stores data in the browser's site storage for `www.bilibili.com`.

Local storage keeps:

- whether the transformed layout is on or off;
- Settings preferences (including Local Cache defaults) and the last open Settings tab;
- the comment pane width;
- the last selected favorite folder for each Bilibili account, keyed by the account's numeric ID.

Extension-local storage (`storage.local`, never synchronized across browsers) keeps the Local Cache pairing token and loopback port when configured.

Session storage is scoped to one browser tab and keeps:

- the selected video list and dock state, so they can be restored after the tab opens another video;
- operation history, when enabled in Settings: video titles, watch URLs, operation kinds, completion times, and for account changes the Bilibili account ID, video ID, and favorite folder ID;
- a performance trace, when enabled in Settings: timings, diagnostic event types, and the current video route. The trace contains no page text.

Local Cache, operation history, and performance recording are off by default.

## How data is used

Bibilili uses Bilibili page content, Bilibili API responses, and stored data only to provide the extension's watch-page layout, video lists, browse panel, account actions, optional Local Cache controls, and Settings.

## Data sharing

Bibilili does not send user data to the developer, analytics services, advertising services, or any third-party remote server.

Bibilili communicates only with Bilibili APIs for the requests described above and, when the user enables and interacts with Local Cache, with the user's loopback `http://127.0.0.1` cache service.

## Data retention

Bibilili does not retain user data on developer-controlled servers.

Local storage remains until the user changes it or clears site data for `www.bilibili.com`. Extension-local pairing data remains until replaced or until the extension is uninstalled. Session storage is removed when the tab closes. Operation history also clears from Settings, and the performance trace expires after 30 minutes. Uninstalling the extension does not clear Bilibili site storage.

## Remote code

Bibilili does not load or execute remote JavaScript or WebAssembly. All extension code is included in the extension package.
