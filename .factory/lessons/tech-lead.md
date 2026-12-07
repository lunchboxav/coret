# Lessons: Tech Lead

Format: factory-roles/protocol/lesson.md. Newest at the bottom.

## L-2026-12-07-01
- role: tech-lead
- scope: candidate
- trigger: self
- evidence: runs/2026-12-07-tech-lead-1.md
- rule: When a task asks for a test "on iOS Safari and Chrome Android", run it in Playwright WebKit and Chromium mobile emulation first. Then hand Didit a self-contained page to open on his real phones, and keep the decision proposed until he has.
- why: The box has no phones. Emulation is close but runs Linux fonts and emoji, so real-device results can't be assumed.

## L-2026-12-07-02
- role: tech-lead
- scope: candidate
- trigger: self
- evidence: runs/2026-12-07-tech-lead-5.md
- rule: The box is shared, so never pull, check out or commit in the shared project checkout. Review PRs in `git worktree add` from `origin/<branch>`, commit `.factory/` from a worktree on `origin/main`, and remove both when done.
- why: Dev had its branch checked out with uncommitted work in `~/work/coret`. A pull or a checkout there would have failed or clobbered that work.

## L-2026-12-07-03
- role: tech-lead
- scope: local
- trigger: correction
- evidence: runs/2026-12-07-tech-lead-6.md, runs/2026-12-07-qa-5.md
- rule: To check built HTML, parse it or join it into one line first (`tr '\n' ' '`), never grep it a line at a time. Vite keeps tags written over several lines as they are.
- why: I reported the font preload as missing from `dist/index.html` on PR #8. It was there, written over several lines. QA caught it.
