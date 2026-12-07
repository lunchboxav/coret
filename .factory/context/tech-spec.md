Status: approved

# Tech spec: Coret

Written by Tech Lead from the approved PRD (`context/prd.md`). Didit changes the status line to approved. Decisions: `decisions/2026-12-07-rendering.md` (proposed), `decisions/2026-12-07-tooling.md` (proposed), `decisions/2026-12-07-x-limits.md`.

## Stack and why
- **Vite + React + TypeScript, static site** (brief). Static hosting on Cloudflare Pages or Vercel, with no server code.
- **Canvas 2D rendering with our own layout engine**, no DOM-to-image library. One layout result feeds both the preview and the export, so R8 (preview equals export) holds by construction. See the rendering decision.
- **Inter** (OFL), self-hosted woff2, latin and latin-ext only, preloaded. Emoji come from the phone's own emoji font (R11).
- **Web Share API Level 2** (`navigator.share({files})`) for sharing, with a download fallback (R13 to R16).
- **localStorage** for the draft and settings, behind `src/anon/` (R3, R4, R21).
- Tooling: npm, Vitest, Playwright (Chromium and WebKit), ESLint and Prettier, Lighthouse CLI. See the tooling decision.

## Architecture
```mermaid
flowchart LR
  T[Textarea in index.html] --> S[src/anon: draft + settings]
  T --> L[src/layout: text to pages]
  L --> P[src/render: draw page on canvas]
  P --> V[Preview: same canvases, scaled]
  P --> E[Export: canvas.toBlob PNG]
  E --> SH[src/share: Web Share or download]
  L --> A[src/alt: alt text per page]
```

| Folder | Owns | Rules |
|---|---|---|
| `src/anon/` | `draft.ts`, `settings.ts`: versioned read and write to localStorage, clear | Imports nothing from the rest of `src/` (ESLint-enforced). Never touches the network. |
| `src/layout/` | `layout(text, size, measure) → Page[]` | Pure function. `measure(str) → width` is injected, so unit tests use a fake measurer and the app uses `ctx.measureText`. Implements R6 and R7. |
| `src/render/` | `drawPage(ctx, page, size, lang)`, `exportPng(page) → Blob` | Fixed style (R26). The mark is drawn in a reserved band at the bottom right that text never enters (R10). |
| `src/alt/` | `altText(page)`, `fitAlt(text, 1000)` | Cut at the last whole word at or under 1,000 characters (R19). |
| `src/share/` | `canShareFiles()`, `share(blobs)`, `download(blobs)` | Share when `navigator.canShare({files})` is true and the page count is 20 or fewer, otherwise download (R13 to R16). Files are named `coret-01.png`, `coret-02.png`, and so on. |
| `src/i18n/` | `id.json`, `en.json`, `t()` | Every UI string lives here. A unit test fails if the keys differ (R22). |
| `src/ui/` | React components | Mobile-first, 360 px minimum width (R23). |
| `src/limits.ts` | `MAX_SHARE_IMAGES = 20`, `ALT_TEXT_MAX = 1000`, page sizes | The only place these numbers live. |

**Fast first input (R24).** The textarea is plain HTML in `index.html`, so it works before React loads. React mounts around it and picks up any text already typed. The JS bundle loads as a deferred module. The font loads in parallel and only blocks drawing, never typing.

**Preview.** Layout and drawing re-run 150 ms after typing stops, off the keystroke path. Canvases are reused and kept at full resolution. Only CSS shrinks them.

**Export.** `canvas.toBlob('image/png')` per page, run one page at a time to keep iOS canvas memory in check. Failures surface as R17's error and keep the text.

**Privacy (R20, R21).** No `fetch` or XHR anywhere in `src/`. A Content-Security-Policy is shipped in `public/_headers` and as a meta tag, with `connect-src 'none'`, `default-src 'self'` and no third-party origins. A future page-view counter needs its own decision and must not carry text. Playwright asserts that no request contains any sample text.

## Data model
```ts
type PageSize = '4:5' | '1:1' | '9:16';          // 1080×1350, 1080×1080, 1080×1920
type Lang = 'id' | 'en';
interface Draft    { v: 1; text: string; updatedAt: number }   // localStorage "coret:draft"
interface Settings { v: 1; size: PageSize; lang: Lang }          // localStorage "coret:settings"
interface Line     { text: string; paraEnd: boolean; sentenceEnd: boolean }
interface Page     { index: number; lines: string[]; text: string }  // text = alt text source
```
Unknown or older `v` values fall back to defaults and are never thrown on. Nothing else is stored.

## Testing approach
Test command: `npm test` (Vitest unit tests). Before a pull request: `npm run check` (lint, typecheck, unit and end-to-end tests).

- **Unit (Vitest):** the layout engine with a fixed-width fake measurer, covering every R6 and R7 case (paragraph, sentence and word breaks, blank lines kept, long URL, long hashtag, emoji ZWJ sequences never split, empty and whitespace-only text). Also `fitAlt`, `src/anon/` round trips and corrupt data, and i18n key parity.
- **End-to-end (Playwright, Chromium Pixel 7 and WebKit iPhone 14):**
  - The PM's 600-word sample produces no split words.
  - Preview and export match pixel for pixel on every page.
  - No network request contains any sample text.
  - No sideways scroll at 360 px.
  - Share and download actions are disabled when the text is empty.
  - The overflow message shows at 21 pages.
- **Performance (R24):** `npm run perf` runs Lighthouse mobile on the production build served locally. Defaults apply: Moto G Power emulation, simulated slow 4G, 4× CPU slowdown and a cold cache. It must score 90 or more. "First input within 1 s" is checked by the textarea being present and editable in the first HTML response, plus an end-to-end test that types under 4× CPU throttling before the JS bundle finishes.
- **Manual on real phones (QA, M1):** emoji list, the share sheet into X with 20 images, and paste-to-share timing (R25), on the phones chosen in Q6.

## Risks
| Risk | How we'd notice | Response |
|---|---|---|
| Canvas text or emoji differ on real iOS Safari or Android Chrome versus emulation | The real-phone spike check before approval, then QA's emoji list | Adjust the font stack. DOM capture stays the fallback, since the spike code exists. |
| X's share targets accept fewer than 20 files from the share sheet | QA's real-phone share test in M1 | Bring it to Didit. Lowering `MAX_SHARE_IMAGES` is a one-line change. |
| Sharing 20 PNGs hits iOS memory or share-size limits | Share fails or the tab reloads in QA | Export one page at a time, release canvases, and if needed use JPEG at quality 0.92 (decision needed). |
| Multiple downloads on iOS Safari prompt once per file | QA download test | Open question 2. |
| Our layout breaks a word in a way unit tests miss | QA's 600-word sample, page-edge review | Add each failing case as a unit test. |
| Lighthouse below 90 as the UI grows | `npm run perf` in each M1 pull request | Keep runtime dependencies to React only. Any new one needs a decision. |
| Font not loaded before the first draw gives wrong line breaks | Preview and export mismatch test | Always await `document.fonts.load` before layout. |

## Open questions
1. [Didit] Run the spike page on your iPhone (Safari) and Android phone (Chrome) and send a screenshot of the numbers. This is needed before the rendering decision and this spec move to approved. It needs the spike page hosted somewhere your phones can open, which is simplest once GitHub sign-in on the shared computer is done.
2. [Tech Lead, M1] Download of many images: separate files (R14 as written) can prompt once per file on iOS Safari. A single ZIP would need a library and a decision. I'll test separate files first and bring a proposal only if QA finds it painful.
3. [QA, M1] Does X's share target accept 20 images from the iOS and Android share sheets? (decisions/2026-12-07-x-limits.md)
