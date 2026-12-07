# Lessons: Dev

Format: factory-roles/protocol/lesson.md. Newest at the bottom.

## L-2026-12-07-01
- role: dev
- scope: candidate
- trigger: self
- evidence: runs/2026-12-07-dev-1.md
- rule: In Vite config and Playwright specs, import JSON with `with { type: 'json' }`, and run the full `npm run check` before opening a pull request, not just the unit tests.
- why: Without the import attribute, Vite 8 and Playwright on Node 24 failed to load the config, and Playwright reported "No tests found" while the command still exited 0.
