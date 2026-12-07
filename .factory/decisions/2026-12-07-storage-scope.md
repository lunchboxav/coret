# Decision: Meaning of "nothing stored"

- Date: 2026-12-07
- Status: approved
- Decided by: Didit

## Context
The brief said "nothing stored" but also asked for local drafts and settings (critique item C1).

## Decision
Nothing is stored on any server. Everything runs and stays on the client, and keeping drafts and settings on the device is allowed.

## Alternatives considered
- No storage anywhere, not even on the device: not chosen.

## Consequences
- Local drafts and settings can live in `src/anon/`.
- The zero-user-text-on-any-server check still applies to every flow.
