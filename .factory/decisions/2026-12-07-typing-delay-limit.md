# Decision: Typing delay limit of 100 ms on the iPhone 13

- Date: 2026-12-07
- Status: approved
- Decided by: Didit

## Context
M1-T11 checks typing with 20 pages at 9:16 on the iPhone 13, because the page images are rebuilt after each pause. The PRD set no limit, so PM recorded the delay as a number only. Tech Lead noted that 100 ms from tap to character is the usual limit for typing to feel instant.

## Decision
The longest allowed delay from a key tap to its character showing on screen is 100 ms, on the iPhone 13 with 20 pages at 9:16. QA measures it from a 60 fps screen recording. Any tap over 100 ms fails M1-T11.

## Alternatives considered
- 200 ms: allows slight visible lag. Rejected.
- Record the number with no limit: no clear pass/fail.

## Consequences
- PM makes this a pass/fail criterion in M1-T11.
- If it fails, Tech Lead's plan is to make the images when the phone is idle, not to loosen the limit.
