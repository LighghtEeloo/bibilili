# Agent Guidelines

Read [AGENTS.local.md](AGENTS.local.md) and [README.md](README.md) before starting.
Project rules take precedence within their scope. Both guides are maintained here by hand.
`CLAUDE.md` links to this file. Edit the target directly.

## Working Agreement

- Reply in the user’s language. Write documentation and identifiers in English unless directed otherwise.
  Keep user-facing strings in the project’s localization system.
- Inspect Git status, relevant code, tests, and design decisions. Preserve unrelated work.
  Identify the observable result and how to check it before changing behavior.
- Work in independently verifiable phases. Update callers and remove superseded paths together.
  Introduce compatibility layers only when requested, with a clear scope and removal condition.
- Parse external input into domain records early. Give states, messages, and errors named representations.
  Prefer plain data unless construction enforces an invariant.
- Keep bug reproducers as regression tests. Pair accepted inputs with rejected cases and check both the
  reported error and the state that must remain unchanged.
- Run the [checks for each affected component](CONTRIBUTING.md#local-checks). Review the diff and commit
  each completed phase separately. Report the checks run, failure output, and any unverified behavior.

## Decisions and Handoffs

Keep each rule in one place. Link to its owner and update incoming links and examples when moving it.
Use direct definitions, one point per paragraph, and concrete terms. Preserve technical examples and
constraints when shortening prose. Reread the result in order.

Small changes need no task file. For a handoff, unresolved experiment, or durable verification record,
use `tasks/YYYY-MM-DD-short-name/README.md` with the start date and a lowercase ASCII slug.
Record the goal, scope, acceptance criteria, current findings, evidence, and next open question.
Resume in the same record. Keep proposals there until the user approves a design decision.
Existing approval in the request or design record suffices.

At closeout, put approved decisions in the design, reproducible cases in tests, and usage changes in the
user guide. Link to those results from any retained record. Keep temporary output and secrets out of Git.

## Commits

Use `prefix: lowercase description` on one line with no trailing period. Describe what changed.
Keep tests or manual verification notes with the implementation. Commit prerequisites before consumers.

| Prefix | When to use |
|--------|-------------|
| `feat` | A user-visible capability that did not exist before. |
| `incr` | Incremental progress on an existing feature: bug fixes, polish, tuning, small additions. |
| `sisy` | Mechanical changes: formatting, linting, renaming passes, internal restructuring with no behavior change. |
| `vibe` | Exploratory, prototype-quality work. Expect rough edges; may be revised or replaced. |
| `repo` | Repository housekeeping: dependency changes, formatter config, file reorganization, one-off maintenance. |
| `docs` | Documentation-only changes, including `AGENTS.md`, `DESIGN.md`, and JSDoc comments. |
| `test` | Adding or updating tests without changing production code. |

Keep version bumps and publication separate from routine commits. Follow the project’s release instructions
when the user requests a release.
