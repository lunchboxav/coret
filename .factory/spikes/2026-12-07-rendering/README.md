# Rendering spike (M0-T3)

Throwaway code that compares three ways to turn a note page into a 1080×1350 PNG:

- **A**: direct Canvas 2D, with Coret's own line breaker deciding every line and page
- **B1**: DOM capture with `html-to-image`
- **B2**: DOM capture with `modern-screenshot`

Run it: `npm i && npm run setup && npx playwright install chromium webkit && npm run spike`.
On a phone: serve this folder over HTTPS, open `index.html`, tap "Run spike", and read the numbers on the page.

Results from 2026-12-07 (Playwright, Pixel 7 emulation in Chromium and iPhone 14 emulation in WebKit, Linux box): see `decisions/2026-12-07-rendering.md`, `result-chromium.png` and `result-webkit.png` (left to right: A, B1, B2).
