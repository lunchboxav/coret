# Lessons: Tech Lead

Format: factory-roles/protocol/lesson.md. Newest at the bottom.

## L-2026-12-07-01
- role: tech-lead
- scope: candidate
- trigger: self
- evidence: runs/2026-12-07-tech-lead-1.md
- rule: When a task asks for a test "on iOS Safari and Chrome Android", run it in Playwright WebKit and Chromium mobile emulation first. Then hand Didit a self-contained page to open on his real phones, and keep the decision proposed until he has.
- why: The box has no phones. Emulation is close but runs Linux fonts and emoji, so real-device results can't be assumed.
