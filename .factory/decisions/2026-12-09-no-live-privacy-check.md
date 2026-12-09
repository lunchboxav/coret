# Decision: No live privacy-header check before launch

- Date: 2026-12-09
- Status: superseded by 2026-12-09-live-privacy-check.md
- Decided by: Didit

## Context
Didit deployed Coret to Netlify himself, so the hosting steps were removed from M1-T12 (883ce77, dce1665). Those steps had included checking the privacy header on the live site with `curl -sI` and rerunning the privacy test against the live address. Removing them meant nobody checks the header on the live site. Tech Lead expects Netlify to serve `_headers` without extra setup.

## Decision
Neither T11 nor T12 gets a live privacy-header check. T9 still covers the header in the build.

## Alternatives considered
- Add one live-header criterion to T11: PM and Tech Lead suggested it. Didit declined.

## Consequences
- PM leaves T11's criteria as they are.
- If the header turns out to be missing on the live site, it is fixed after launch.
