# Decision: Check the privacy header on the live site before launch

- Date: 2026-12-09
- Status: approved
- Decided by: Didit
- Supersedes: 2026-12-09-no-live-privacy-check.md

## Context
Earlier today Didit skipped the live privacy-header check. Once it was explained that the header (`Content-Security-Policy` with `connect-src 'none'`) is what stops the browser from sending typed text anywhere, he reversed that call.

## Decision
T11 gets one pass/fail criterion. On the Netlify address, the response must include `content-security-policy` containing `connect-src 'none'` (checked with `curl -sI`). QA runs it alongside the other T11 checks and reruns it if the site redeploys before the launch post.

## Alternatives considered
- Skip it and rely on T9's build tests: Didit's first choice, which he reversed.

## Consequences
- PM adds the criterion to M1-T11.
- If the header is missing on the live site, launch waits until Tech Lead and Dev fix it.
