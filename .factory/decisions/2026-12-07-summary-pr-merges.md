# Decision: Boss merges .factory-only summary PRs

- Date: 2026-12-07
- Status: approved
- Decided by: Didit

## Context
Bots sometimes can't push run summaries straight to main from the group chat, so they open notes-only pull requests instead. Waiting for Didit on each one slowed status tracking.

## Decision
Boss may merge, without asking, any pull request whose changed files are all under `.factory/` (run summaries, lessons, notes). Boss checks the file list before merging. Pull requests that touch code or anything outside `.factory/` still need Didit's approval.

## Alternatives considered
- Didit merges every summary PR: too slow while he is away.

## Consequences
- Run summaries reach main quickly, so tasks can be checked off.
- Code merges still go through Didit.
