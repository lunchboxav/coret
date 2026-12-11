# Lessons: QA

Format: factory-roles/protocol/lesson.md. Newest at the bottom.

## L-2026-12-07-01
- role: qa
- scope: candidate
- trigger: self
- evidence: runs/2026-12-07-qa-1.md
- rule: When a criterion says "paste", test a real clipboard paste (Ctrl+V with clipboard permission in Chromium), not only a synthetic ClipboardEvent, and confirm the value matches the input exactly.
- why: Dev's e2e test for M1-T1 dispatched a synthetic paste event and set the value by hand, which can pass even if the browser's own paste path behaves differently.

## L-2026-12-07-02
- role: qa
- scope: candidate
- trigger: self
- evidence: runs/2026-12-07-qa-2.md
- rule: When a criterion says "an automated test fails if X", break X on purpose (remove a key, add an extra one, blank a value), confirm the test goes red with a clear message, then restore the files.
- why: A passing test only shows the happy path; M1-T2's parity criterion is about the test catching a gap, which only a deliberate break proves.

## L-2026-12-07-03
- role: qa
- scope: candidate
- trigger: self
- evidence: runs/2026-12-07-qa-3.md
- rule: For layout code tested with a fake measurer, also run it with real canvas measureText in Chromium and WebKit, plus a seeded random-input run checking that no content is lost and no token is split.
- why: Dev's M1-T4 tests use a 10 px-per-grapheme measurer, which can't show how real glyph widths move line and page breaks.

## L-2026-12-07-04
- role: qa
- scope: candidate
- trigger: self
- evidence: runs/2026-12-07-qa-4.md
- rule: To test "save on close", don't rely on Playwright WebKit's `page.close()`, which fires no `pagehide` or `visibilitychange`. Test it with a Chromium tab close, leaving the page in both engines, and a persistent browser profile closed and reopened. Mark real Safari tab close as a real-phone check.
- why: In M1-T3 a WebKit tab closed within 300 ms lost the last keystrokes only because the test tool never fired the events, which could pass as a bug or hide one.

## L-2026-12-07-05
- role: qa
- scope: local
- trigger: self
- evidence: runs/2026-12-07-qa-7.md
- rule: When a criterion is about how emoji or fonts look "in WebKit", check that colour emoji were drawn (count colour pixels, look at one export), and record that headless WebKit on Linux uses Noto Color Emoji, not Apple Color Emoji. A pass there is not iPhone evidence, so keep the real-phone check open.
- why: In M1-T6 the export-vs-preview test passed with 0 differing pixels in both engines, but both sides used the same Linux emoji font, so it can't show how emoji look on iOS Safari.

## L-2026-12-09-01
- role: qa
- scope: candidate
- trigger: self
- evidence: runs/2026-12-09-qa-1.md
- rule: For every button that starts an action (share, download, export, submit), double-tap it and tap it again while the first action is still running, and count the side effects (files saved, share calls, alerts). Treat "Invalid input" as covering repeated taps, not just odd text.
- why: In M1-T7 the shared checklist had no repeated-tap item; only Boss's extra check caught that a double tap saved every image twice and that a second share tap showed a false error.

## L-2026-12-10-02
- role: qa
- scope: candidate
- trigger: self
- evidence: runs/2026-12-10-qa-2.md
- rule: For any "fits" or "no overlap" criterion on drawn text, test the widest allowed input (for example 30 wide emoji, not only 30 wide letters) with real canvas rendering in both engines and both languages, and measure the ink bounds and gaps in pixels. Don't rely on unit tests that use a fake measurer.
- why: In M1-T13a the footer unit test used a fake emoji width and skipped the width check at the 20 px floor, so it passed while 30 basketball emoji in the name covered the page number.

## L-2026-12-11-01
- role: qa
- scope: candidate
- trigger: self
- evidence: runs/2026-12-11-qa-3.md
- rule: When a change adds a script that starts its own server and then measures or tests it (perf, e2e, screenshot jobs), occupy its port with a different page first and check the script fails, or still measures the right app. Treat "Errors" as covering the harness, not only the app.
- why: In M1-T10 `npm run perf` printed 100/100/100 and exited 0 while port 4174 served a page titled "NOT CORET", because it accepted any OK response; the shared checklist had no harness item.
