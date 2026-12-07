# Conventions: Coret

Started from the brief. Commands set by Tech Lead in M0-T3 (decisions/2026-12-07-tooling.md). They become real once M1's scaffold task lands `package.json`.

## Commands
- Install: `npm ci` (once per machine: `npx playwright install --with-deps chromium webkit`)
- Run locally: `npm run dev` (Vite, http://localhost:5173)
- Test: `npm test` (Vitest unit tests, single run)
- End-to-end: `npm run test:e2e` (Playwright, Chromium Pixel 7 and WebKit iPhone 14)
- Lint: `npm run lint` (ESLint + Prettier check)
- Typecheck: `npm run typecheck` (`tsc -b --noEmit`)
- Build: `npm run build` (output in `dist/`)
- Performance: `npm run perf` (build, serve `dist/`, Lighthouse mobile, fails under 90)
- Everything before a pull request: `npm run check` (lint, typecheck, test, test:e2e)

## Stack
- Vite + React + TypeScript, built as a static site.
- Everything runs in the browser. No backend, no database.
- Pages are drawn with Canvas 2D from Coret's own layout engine. No DOM-to-image libraries (decisions/2026-12-07-rendering.md).
- No runtime dependencies beyond React and ReactDOM without a decision record.

## Folder rules
- `src/anon/`: anonymous-first plumbing (local drafts, settings). It must not import from the rest of the app, so it can be extracted into a shared kit later. ESLint enforces this.
- `src/layout/` is pure: no DOM, no canvas. Text measurement is passed in.
- Limits (20 images, 1,000-character alt text, page sizes) live only in `src/limits.ts`.
- Fonts are self-hosted under the app's assets. No font CDNs.
- Tests sit next to the code as `*.test.ts`. End-to-end tests live in `e2e/`.

## Product rules
- UI copy in Bahasa Indonesia by default, with an English toggle. No hard-coded UI strings outside the translation files.
- Mobile-first: design and test on a phone-sized screen first, 360 px minimum.
- The notes style is generic and never copies Apple Notes or another brand's UI.

## Never
- Send user text to any server, analytics tool or third-party script. No `fetch` or XHR in `src/`.
- Add tracking beyond privacy-friendly page-view counts.
- Commit secrets or tokens.
