# Decision: Maximum typing delay on the test iPhone

- Date: 2026-12-07
- Status: approved
- Decided by: Didit

## Context
Tech Lead's review of PR #15 noted that the page images are made again after each typing pause, which could make typing lag on a phone with many pages. M1-T11 recorded the delay but had no pass limit, and the PRD sets none.

## Decision
On Didit's iPhone 13 in Safari, with 20 pages at 9:16, no key tap may take more than 100 ms to show its character in the text field. Tech Lead noted that 100 ms is the usual limit for typing to feel instant.

## Alternatives considered
- 200 ms (a slight lag is acceptable): not chosen.
- Recording the delay without a limit: not chosen.

## Consequences
- The M1-T11 typing check is pass/fail at 100 ms, measured from a 60 fps screen recording.
- If the check fails, the fix is in how the images are made (for example, while the phone is idle), not a looser limit, unless Didit changes this decision.
