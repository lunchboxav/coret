# Decision: Looks, auto-fit sizes and new settings fields

- Date: 2026-12-09
- Status: approved
- Decided by: Tech Lead

## Context
M1-T13 adds auto-fit type, three looks, and a name in the footer (decisions/2026-12-09-design-pass-details.md). These change the page drawing data and the stored settings, which later tasks build on.

## Decision
- Auto-fit is a pure `fitText()` in `src/layout/fit.ts`. Today's 44/66 is the floor. Only one-page notes get bigger, choosing from the fixed sizes 52, 60, 72, 88, 104 and 120 px, with line height at 1.5×. Larger sizes are laid out by scaling the line width, with a 1% margin, so the measurer stays the same.
- Looks are colour tokens in `src/render/looks.ts`:
  - Kertas: `#fbfaf7`, `#2b2b2b`, `#6b675f`.
  - Gelap: `#191a17`, `#ecebe6`, `#a9a79f`.
  - Hijau: `#0f5c3a`, `#ffffff`, `#cfe6d8`.
  Each pair is at least 4.5:1, and a unit test enforces it. Looks never change fonts or metrics.
- `Settings` in `coret:settings` gains `name` (default `''`, at most 30 graphemes) and `look` (default `'kertas'`), still `v: 1`. Missing or unknown values fall back silently.

## Alternatives considered
- Measuring at every font size with the canvas: this needs a measurer per size and more work per keystroke, and scaling gives the same result within the 1% margin.
- Shrinking long notes to fit fewer pages: ruled out by P4.
- Bumping the settings to `v: 2`: there's no migration to do, since new fields default safely.
- Keeping today's mark colour `#8f8b82`: it's only 3.25:1, so it fails the 4.5:1 criterion.

## Consequences
- The default look's mark gets slightly darker than in images made before T13.
- Adding a look later means one new entry and its strings. Adding sizes means one list.
- T10 measures speed with auto-fit in place.
