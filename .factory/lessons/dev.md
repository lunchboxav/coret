# Lessons: Dev

Format: factory-roles/protocol/lesson.md. Newest at the bottom.

## L-2026-12-07-01
- role: dev
- scope: candidate
- trigger: self
- evidence: runs/2026-12-07-dev-1.md
- rule: In Vite config and Playwright specs, import JSON with `with { type: 'json' }`, and run the full `npm run check` before opening a pull request, not just the unit tests.
- why: Without the import attribute, Vite 8 and Playwright on Node 24 failed to load the config, and Playwright reported "No tests found" while the command still exited 0.

## L-2026-12-07-02
- role: dev
- scope: local
- trigger: self
- evidence: runs/2026-12-07-dev-2.md
- rule: When `t()` reads a module-level locale, set the locale in the event handler before the React state update. Don't set it in an effect.
- why: In M1-T2, setting the locale in `useLayoutEffect` meant the re-render still read the old language, so React-rendered strings stayed Indonesian after switching. Only the e2e tests caught it.

## L-2026-12-07-03
- role: dev
- scope: local
- trigger: failure
- evidence: runs/2026-12-07-dev-5.md
- rule: Before running `npm run check` in the shared checkout, make sure no leftover `vite preview --port 4173` from an earlier aborted run is still alive (check with `ps`). Stop only processes your own checkout started. Use a different port for one-off preview scripts.
- why: In M1-T5, an aborted check left a preview server holding port 4173. The next `npm run check` failed with "port already used", and if it had reused that server it would have tested a stale build.

## L-2026-12-09-01
- role: dev
- scope: candidate
- trigger: failure
- evidence: runs/2026-12-09-dev-10.md
- rule: Avoid stacking a fix PR on a feature branch that is waiting to merge. If a PR has to be stacked, say in its description and in the hand-off that it must be retargeted to main before the base PR merges, and after any merge, check with `git merge-base --is-ancestor` that the stacked commit reached main.
- why: In M1-T7, #23 was stacked on #19's branch. #19 merged first, then #23 merged into the already merged branch, so the fixes QA needed never reached main and the live site shipped with the bugs.

## L-2026-12-09-02
- role: dev
- scope: candidate
- trigger: self
- evidence: runs/2026-12-09-dev-11.md
- rule: When a task tightens the page's CSP, run the whole e2e suite, not just the new spec. Test helpers that read blobs back with `fetch` break under `connect-src 'none'`, and Playwright's `bypassCSP` doesn't cover meta-tag CSP in WebKit, so strip the meta tag with `page.route` instead.
- why: In M1-T9, the new CSP failed 17 existing export and share tests in both browsers. The app was fine; only the tests' `fetch(blob:)` readback was blocked.

## L-2026-12-10-01
- role: dev
- scope: local
- trigger: self
- evidence: runs/2026-12-10-dev-12.md
- rule: In e2e tests, after changing the note, wait until the preview canvases show that text (their aria-labels) before reading `data-export="ready"` or canvas attributes. The preview follows the note after a 150 ms delay, so the previous text's "ready" state can satisfy the wait.
- why: In M1-T13a, the new design e2e read the font size while the preview still showed the previous sample, so "Halo" looked like it was still at 44 px.

## L-2026-12-10-02
- role: dev
- scope: local
- trigger: failure
- evidence: runs/2026-12-10-dev-13.md
- rule: Never write a test assertion behind a condition that skips exactly the case where the behaviour can fail. For a size floor or limit, assert the requirement (it fits, no overlap) in every case, including at the limit.
- why: In M1-T13a, `footer.test.ts` checked the footer width only when the size was above the 20 px floor. A name of 30 wide emoji hit the floor, overflowed, and QA caught it on #39.

## L-2026-12-11-01
- role: dev
- scope: local
- trigger: self
- evidence: runs/2026-12-11-dev-1.md
- rule: When a test loops over page sizes, don't assume a note that has N pages at one size still has N pages at another. Record the page count and breaks before the change under test, and compare against that.
- why: In M1-T13b, a note with 3 pages at 4:5 had 4 pages at another size, so the look test's fixed "3 pages" assertion failed even though the look kept the breaks.

## L-2026-12-11-02
- role: dev
- scope: local
- trigger: self
- evidence: runs/2026-12-11-dev-2.md
- rule: When an existing e2e test fails on a timeout while waiting for `data-export="ready"`, rerun it on the unchanged base commit before blaming the change, and record both results. Don't raise the timeout or edit the test inside an unrelated task.
- why: In the M1-T13b spacing fix, the `gelap` and `hijau` look tests timed out in full `npm run check` runs. They take 20 to 29 s when they pass and failed the same way on the unchanged `1299ed3`, so the failure was a slow test near its 30 s limit.

## L-2026-12-11-03
- role: dev
- scope: local
- trigger: self
- evidence: runs/2026-12-11-dev-3.md
- rule: Start the full `npm run perf && npm run check` detached (`setsid nohup ... > log 2>&1 &`, ending with `echo exit=$?`) and read the log, rather than running it in the foreground of a shell call. After any cut-off run, kill leftover `vite preview` processes before rerunning.
- why: In M1-T10, two foreground runs of the 3 to 4 minute check were aborted when my session was interrupted, losing the result and leaving a preview server on port 4173.

## L-2026-12-13-01
- role: dev
- scope: candidate
- trigger: self
- evidence: runs/2026-12-13-dev-1.md
- rule: When a button uses `aria-disabled="true"` so a tap can still show a hint, click it in Playwright with `{ force: true }`, and assert `aria-disabled` separately.
- why: Playwright treats `aria-disabled` as disabled and waits for it to enable, so the M1-T15a "tap shows the hint" tests timed out at 30 s instead of tapping.

## L-2026-12-13-02
- role: dev
- scope: local
- trigger: self
- evidence: runs/2026-12-13-dev-1.md
- rule: When a control moves behind a view that needs text to open, pick the size or look on a one-character note before filling the long text, then wait until the canvases' aria-labels show the long text. Don't fill first and switch after.
- why: In M1-T15a, filling the emoji list and then switching to 9:16 laid out and exported it twice, and the WebKit export test hit its 30 s limit.

## L-2026-12-13-03
- role: dev
- scope: candidate
- trigger: self
- evidence: runs/2026-12-13-dev-2.md
- rule: When React state mirrors a DOM element React doesn't own (such as a static textarea), read it with `useSyncExternalStore` (subscribe to its events, snapshot its value), not with `useState` plus a listener added in an effect.
- why: In M1-T15a, text set between the first render and the effect adding its listener never reached state. The preview button stayed `aria-disabled` with text in the field, which showed up in T15b as a 30 s WebKit e2e timeout.

## L-2026-12-13-04
- role: dev
- scope: candidate
- trigger: self
- evidence: runs/2026-12-13-dev-2.md
- rule: For a "never flashes X" fix, record every animation frame in the page with requestAnimationFrame until the end state shows, and run the test once with the fix turned off to prove it fails.
- why: The T15a empty-message flash lasted about 0.2 s, so a normal Playwright wait would pass whether or not it happened. The frame recorder caught 22 bad frames on the old behaviour.
