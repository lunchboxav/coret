# Lessons: QA

Format: factory-roles/protocol/lesson.md. Newest at the bottom.

## L-2026-12-07-01
- role: qa
- scope: candidate
- trigger: self
- evidence: runs/2026-12-07-qa-1.md
- rule: When a criterion says "paste", test a real clipboard paste (Ctrl+V with clipboard permission in Chromium), not only a synthetic ClipboardEvent, and confirm the value matches the input exactly.
- why: Dev's e2e test for M1-T1 dispatched a synthetic paste event and set the value by hand, which can pass even if the browser's own paste path behaves differently.
