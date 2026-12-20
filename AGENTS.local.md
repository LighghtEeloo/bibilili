# Bibilili Project Rules

Bibilili combines a no-build Manifest V3 extension with an optional Rust cache service.
These rules supplement [AGENTS.md](AGENTS.md), copied verbatim from
`default-workspace/tools/new-dsh-plugin/AGENTS.template.md`. Refresh it by copying the template.
Write the README, design, and other project documentation in English unless requested otherwise.

## Task Records

Small changes need no task file. For handoffs, unresolved experiments, or durable verification evidence,
use `tasks/YYYY-MM-DD-short-name/README.md` with the start date and a lowercase ASCII slug.
Record the goal, scope, acceptance criteria, findings, evidence, and open questions.
Resume in the same record. At closeout, link to approved decisions in the design, regression tests,
and updated usage instructions. Keep temporary output and secrets out of Git.

## Where to Make a Change

| Question | Source |
| --- | --- |
| What can users install and do today? | [README.md](README.md) |
| What behavior and architecture have been agreed on? | [DESIGN.md](DESIGN.md) |
| What data does the extension handle? | [PRIVACY.md](PRIVACY.md) |
| How do contributors verify, package, and release each component? | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Which scripts run, in what order, and with which permissions? | [manifest.json](manifest.json) |

Keep implementation details beside the code. Document public concepts, record shapes, controllers, and
lifecycle methods with concise JSDoc. Start comments explaining host-specific selectors, fallbacks,
or lifecycle rules with `Note: `. Keep CSS readable through selectors and stable class names.

Before and after editing the design, review concept order, clarity, and overlap across sections.
Define each term once. Use short, precise, impersonal paragraphs, each covering one concept and its
properties. Keep proposals, implementation history, and test results separate from design intent.
Use analogies sparingly and only for established programming concepts.

## Extension and Cache Boundaries

Follow the script order in the manifest. The content scripts own watch-page reconciliation.
Keep UI strings synchronized across `en`, `zh_CN`, and `zh_TW` in [_locales](_locales/).

For [Local Cache](DESIGN.md#local-cache), trace a request from the content client through the
[background relay](src/background.js) to the [Rust service](bibilili-cache/src/). Preserve optional
loopback access and token authentication. Keep download jobs and filesystem writes in the service.
The watch page must remain usable with caching disabled or the service offline.

Respect DOM ownership:
- Bibilili owns the layout root, stage, panes, source bar, list rail, video cards, extension classes, and bookkeeping attributes.
- Bilibili owns the player, comments, list roots, links, controls, and network-backed page content.
- The extension may move page-owned player and comment nodes into extension containers.
- The extension must not replace player controls, comment controls, playback logic, or Bilibili navigation logic.
- The extension removes only nodes it owns.

Represent source kinds as a closed set. Use the existing source-kind constants and stable ordering instead of free-form labels or ad hoc strings.

Extract list data into typed records before rendering. Required video item fields are target URL and title; skip items missing either field.

Keep reconciliation explicit. Mutation handling, same-tab navigation handling, moved-node restoration, and source-root hiding must remain easy to reason about.

## JavaScript Style

Use plain browser JavaScript that runs directly as a Manifest V3 content script.

- Prefer classes with documented methods for stateful concepts such as discovery, adapters, layout ownership, and controllers.
- Prefer constants for selector lists, source ordering, attribute names, class names, and timing values.
- Prefer small methods with clear receivers over large free functions.
- Avoid stringly typed state when a closed set or named record shape is available.
- Keep DOM queries scoped and de-duplicate candidates before acting on them.
- Treat broad Bilibili selectors as fallbacks. Prefer stable IDs and named classes first.
- Do not add runtime dependencies unless the task explicitly requires them.
- Do not introduce TypeScript, bundlers, transpilers, or package scripts unless the project intentionally moves to a build step.

Fail visibly for programmer errors during development, but avoid breaking the host page for expected Bilibili variation. Missing player means the extension does not mount. Missing comments or valid list items means that component stays absent until reconciliation finds it.

## CSS Style

The stylesheet owns the transformed viewport layout.

- Keep extension selectors under `#bibilili-layout-root` or `.bibilili-*` where possible.
- Use stable dimensions for panes, docks, rails, cards, buttons, and thumbnails so late-loading metadata does not resize the player.
- Keep the document body from becoming the primary scroll surface after mount.
- The comment pane owns vertical scrolling.
- The list rail owns horizontal scrolling.
- Hide page-owned source roots only through the extension bookkeeping attribute.
- Avoid decorative-only styling that competes with Bilibili content.

## Verification

Use the [component checks](CONTRIBUTING.md#local-checks). For extension behavior changes, ask the user
to reload the extension before live checks. Record which browsers and scenarios were actually tested.
For a cross-component cache change, verify both sides and exercise the affected flow with the service
available and unavailable. Check [privacy disclosures](PRIVACY.md) when permissions or data flows change.
