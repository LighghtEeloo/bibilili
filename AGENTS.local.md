# Bibilili Project Rules

Bibilili is a no-build Manifest V3 extension with an optional Rust cache service.
Keep the extension in plain browser JavaScript without runtime dependencies unless explicitly requested.
Write project documentation in English unless the user specifies another language.

## Where to Make a Change

- [README.md](README.md) covers installation and current behavior.
- [DESIGN.md](DESIGN.md) defines product behavior and architecture. Before changing the watch page,
  read [DOM ownership](DESIGN.md#dom-ownership) and the affected component section. For changes across
  the extension and service, start with [Local Cache](DESIGN.md#local-cache).
- [manifest.json](manifest.json) defines script order and permissions. Review [PRIVACY.md](PRIVACY.md)
  when permissions or data flows change.
- [CONTRIBUTING.md](CONTRIBUTING.md) covers verification, packaging, and releases.

## Extension Conventions

- Keep UI strings in sync across `en`, `zh_CN`, and `zh_TW` in [_locales](_locales/).
- Document record shapes and lifecycle contracts in JSDoc. Use `Note: ` for workarounds tied to
  Bilibili selectors or page behavior.
- Scope extension styles to `#bibilili-layout-root` or `.bibilili-*` where possible.

## Workflow

Run the [checks for each affected component](CONTRIBUTING.md#local-checks). For browser behavior changes,
ask the user to reload the extension before live checks. Report the browsers and scenarios tested.

For handoffs, unresolved experiments, or durable evidence, use `tasks/YYYY-MM-DD-short-name/README.md`.
Record the goal, acceptance criteria, findings, and open questions. Link to decisions and tests at closeout.
Skip task files for routine changes.

Refresh [AGENTS.md](AGENTS.md) by copying `default-workspace/tools/new-dsh-plugin/AGENTS.template.md`
verbatim. Keep project-specific rules here.
