# M1: MVP

Goal: someone pastes a note on their phone and shares correctly split, marked images with alt text, with nothing leaving the device.

Written by PM from the approved PRD and tech spec. Every PRD requirement (R1–R26) maps to at least one task below. Fixed test inputs: `.factory/fixtures/sample-600-id.txt` ("the sample") and `.factory/fixtures/emoji-list.txt` ("the emoji list"). "Phone viewport" means 360 px wide unless stated.

Didit approved the canvas rendering choice on 2026-12-07 (`decisions/2026-12-07-rendering.md`), so no task is blocked on it. Real-phone emoji and font checks stay in M1-T11.

Plans by Tech Lead. Order: M1-T1 first, since it creates the project. M1-T2, M1-T3 and M1-T4 can then run in parallel, but T2 and T3 both edit `src/anon/`, `src/ui/App.tsx` and the i18n files, so merge them one after the other and rebase. M1-T8 only needs M1-T4 and can run beside M1-T5 to M1-T7.

## Coverage
| Requirement | Tasks |
|---|---|
| R1 | T1 |
| R2 | T7 |
| R3 | T3, T11 |
| R4 | T2, T5 |
| R5 | T4, T5 |
| R6, R7 | T4 |
| R8 | T6 |
| R9 | T5, T6 |
| R10, R12, R26 | T5, T13 |
| R27, R28, R29 | T13 |
| R30 | T13, T15 |
| R11 | T6, T11 |
| R13 | T7, T11, T14 |
| R14, R15, R16 | T7 |
| R17 | T6 |
| R18, R19 | T8, T11 |
| R20, R21 | T9 |
| R22 | T1, T2 |
| R23 | T1 |
| R24 | T10 |
| R25 | T11 |
| Launch day | T12 |

## M1-T1: Writing screen
- Serves: R1, R22, R23
- Depends on: none
- Acceptance criteria:
  - [ ] Opening the site shows a text field the user can type and paste into, with no login, sign-up or account prompt anywhere on the page.
  - [ ] All visible UI text is in Bahasa Indonesia on a first visit.
  - [ ] Pasting the sample shows all of it in the field, with blank lines kept.
  - [ ] At a 360 px wide viewport, the page has no sideways scroll, with the field empty and with the sample pasted.
  - [ ] The project's test command runs and passes.
- Plan:
  - Approach: Scaffold the app and build the writing screen in one run. Create the Vite + React + TypeScript project with every script from `conventions.md` except `perf` (that comes in M1-T10), plus ESLint, Prettier, Vitest and Playwright configs. The textarea is plain HTML in `index.html` (`<textarea id="note">`), so typing works before any script loads; React mounts into a separate `#app` root and reads and updates that textarea by id rather than re-rendering it. UI strings come from `src/i18n/id.json` through `t()` from day one, even though English arrives in M1-T2.
  - Files: `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, `eslint.config.js` (include the `no-restricted-imports` rule for `src/anon/` now, as in the tooling decision), `.prettierrc`, `playwright.config.ts`, `index.html`, `src/main.tsx`, `src/ui/App.tsx`, `src/ui/app.css`, `src/i18n/index.ts`, `src/i18n/id.json`, `src/limits.ts` (the three page sizes, `MAX_SHARE_IMAGES = 20`, `ALT_TEXT_MAX = 1000`), `e2e/writing.spec.ts`.
  - Playwright runs against the production build (`webServer`: `npm run build && npx vite preview --port 4173`), never the dev server, so HMR traffic never confuses the privacy test in M1-T9. Projects: Chromium with Pixel 7 and WebKit with iPhone 14. Tests that need 360 px set `viewport: { width: 360, height: 780 }`.
  - Tests: e2e opens the site and checks there's no login, sign-up or account text, checks the textarea accepts the fixture sample (read from `.factory/fixtures/sample-600-id.txt`) with blank lines intact, and checks `document.documentElement.scrollWidth <= 360` both empty and with the sample pasted. A unit test checks `t()` returns the Indonesian string for a key.
  - Test command: `npm run check`
  - Risks: Keep `textarea` free of a React-controlled `value`, or React will overwrite text typed before it mounted (that breaks M1-T10). Use `box-sizing: border-box` and `width: 100%` on the textarea, with no fixed widths, to avoid sideways scroll.

## M1-T2: Language toggle
- Serves: R4, R22
- Depends on: M1-T1
- Acceptance criteria:
  - [ ] A visible toggle switches every UI string between Bahasa Indonesia and English without reloading or losing typed text. (Since M1-T15, the toggle lives in the small menu on the writing screen; decisions/2026-12-13-writing-first-redesign.md.)
  - [ ] An automated test fails if any UI string exists in one language and not the other.
  - [ ] After choosing English and reloading, the UI is in English.
  - [ ] If the saved language setting is missing, unreadable or an unknown value, the UI opens in Bahasa Indonesia with no error shown.
- Plan:
  - Approach: Add `src/i18n/en.json`, a `lang` state in the app with a visible ID/EN toggle, and `src/anon/settings.ts` for the saved language. Switching language only re-renders labels; the textarea isn't touched, so typed text stays. `settings.ts` reads `coret:settings`, and any parse error, missing key, wrong `v` or unknown `lang` value falls back to `{ v: 1, size: '4:5', lang: 'id' }` silently. Writes are wrapped in try/catch.
  - Files: `src/i18n/en.json`, `src/i18n/index.ts`, `src/i18n/i18n.test.ts` (key parity in both directions, plus no empty values), `src/anon/settings.ts`, `src/anon/settings.test.ts` (round trip, missing, invalid JSON, `v: 2`, `lang: 'fr'`), `src/ui/LangToggle.tsx`, `src/ui/App.tsx`, `e2e/language.spec.ts` (type text, toggle, the text is still there, reload, still English).
  - Test command: `npm run check`
  - Risks: `src/anon/` must import nothing from the rest of `src/`, including types, so define `Lang` and `PageSize` inside `src/anon/settings.ts` and re-export them from there. Set `<html lang>` when the language changes.

## M1-T3: Draft saved on the device
- Serves: R3, R21
- Depends on: M1-T1
- Acceptance criteria:
  - [ ] Typing text, closing the tab and reopening the site in the same browser shows the same text.
  - [ ] A clear action empties the field; after a reload the field is still empty.
  - [ ] Reloading with no saved draft shows an empty field and no error.
  - [ ] If the saved draft is unreadable or from an unknown version, the field opens empty and no error is shown.
  - [ ] In a private window, the site still works for typing; nothing breaks if the draft can't be saved.
  - [ ] The browser's storage for the site holds only the draft and the settings, nothing else.
- Plan:
  - Approach: `src/anon/draft.ts` with `loadDraft()`, `saveDraft(text)` and `clearDraft()` on the `coret:draft` key, using `{ v: 1, text, updatedAt }`. Save 300 ms after input stops and also on `pagehide` and `visibilitychange` to hidden, so closing the tab right after typing still saves. On start, load the draft into the textarea only if the textarea is still empty (text typed before the script loaded wins). A clear button empties the field and calls `clearDraft()`. Every storage call is wrapped in try/catch and failures are ignored quietly, which covers private windows and full storage.
  - Files: `src/anon/draft.ts`, `src/anon/draft.test.ts` (round trip, no draft, invalid JSON, `v: 2`, `setItem` throwing), `src/ui/App.tsx`, `src/ui/ClearButton.tsx`, `src/i18n/id.json`, `src/i18n/en.json`, `e2e/draft.spec.ts`.
  - E2e: type, close the page, open a new page in the same context, and the text is there. Clear and reload, and the field is empty. Stub `Storage.prototype.setItem` to throw, then type, and there's no error and the field works. After typing and changing language, `Object.keys(localStorage)` is exactly `coret:draft` and `coret:settings` (or a subset).
  - Test command: `npm run check`
  - Risks: No confirm dialog on clear, since the criteria say the action empties the field. Don't save an empty draft as an object; remove the key instead, so storage stays minimal.

## M1-T4: Splitting text into pages
- Serves: R5, R6, R7
- Depends on: M1-T1
- Acceptance criteria:
  - [ ] For the sample at 4:5, no word, URL, hashtag or emoji is split across two pages.
  - [ ] When a paragraph end fits on a page, the page breaks there; otherwise at the last sentence end that fits; otherwise at the last word that fits. Each of the three cases has its own automated test.
  - [ ] Paragraph breaks and blank lines from the text appear in the pages.
  - [ ] A URL longer than one line (the sample's URL) wraps onto the next line within the same page and is never split across pages.
  - [ ] A single word longer than one line wraps within the page and is never split across pages.
  - [ ] Joined emoji (the family 👨‍👩‍👧‍👦 and the flags in the emoji list) are never split across lines or pages.
  - [ ] Empty or whitespace-only text gives zero pages; one short word gives exactly one page.
  - [ ] Text that ends with blank lines doesn't produce an empty last page.
  - [ ] The page count changes when text is added or removed.
- Plan:
  - Approach: `layout(text, size, measure)` in `src/layout/` is a pure function returning `Page[]`. Page metrics (text box width, line height, lines per page for each size, after removing the mark band) live in `src/layout/metrics.ts` and are shared with M1-T5's renderer. Steps:
    1. Split into paragraphs on `\n`, keeping blank lines as empty lines.
    2. Split each paragraph into tokens with `Intl.Segmenter` (`granularity: 'word'`), then group into words plus their trailing spaces. A token is a sentence end if it ends with `.`, `!`, `?` or `…`, optionally followed by a closing quote or bracket, and is followed by a space or the paragraph end.
    3. Wrap tokens greedily into lines with `measure`. A token wider than the line (the long URL or a long word) is cut into graphemes (`Intl.Segmenter`, `granularity: 'grapheme'`), so ZWJ emoji and flags are never split, and its pieces are marked as one unbreakable run.
    4. Fill a page up to its line count. When the next line doesn't fit, break after the last paragraph end on the page; if there's none, after the last sentence end; otherwise before the line that doesn't fit. Never break inside an unbreakable run. Re-wrap the rest of the text from that break onto a new page, so a sentence break in the middle of a line moves the rest of that line to the next page.
    5. Drop blank lines at the start of a page and at the end of the text, so there's no empty last page. Empty or whitespace-only text returns `[]`.
    `Page.text` is the original text of the page (trimmed), used by M1-T8 for alt text. Allow `Line` to carry extra flags if needed (`paraEnd`, `sentenceEnd`, `run`); the spec's model is a starting point.
  - Files: `src/layout/layout.ts`, `src/layout/tokens.ts`, `src/layout/metrics.ts`, `src/layout/layout.test.ts`, `src/layout/fixture.test.ts`.
  - Tests use a fake measurer (10 px per grapheme) and tiny metrics (for example 20 graphemes per line, 4 lines per page) so each case is easy to read: paragraph break, sentence break, word break (one test each), blank lines kept, a URL longer than one line, a long word, the family emoji and flags at a line edge, `''` and `'  \n\n '` giving `[]`, one word giving one page, trailing blank lines, and the page count changing as text is added and removed. `fixture.test.ts` runs the sample and the emoji list at 4:5 with real-size metrics and checks that joining every page's text gives back the original text, and that no page starts or ends in the middle of a token.
  - Test command: `npm test`
  - Risks: Indonesian abbreviations such as `dll.` and `dsb.` count as sentence ends. That only moves a page break and never cuts a word, so it's acceptable for M1. An unbreakable run longer than a whole page is impossible at our sizes. If it happens, break it at the page end anyway and add a test. The fake measurer won't catch real kerning, so M1-T6 compares against real canvas measurements.

## M1-T5: Page preview, sizes and mark
- Serves: R4, R5, R9, R10, R12, R26
- Depends on: M1-T4
- Acceptance criteria:
  - [ ] Every page of the sample appears in the preview, in order, and the preview updates after the user stops typing.
  - [ ] The user can pick 4:5, 1:1 or 9:16; 4:5 is selected on a first visit; changing size changes page shape and re-splits the text.
  - [ ] The chosen size is still selected after a reload.
  - [ ] Every page shows the mark in a bottom corner: "ditulis di Coret" in Bahasa Indonesia, "written in Coret" in English. It has no domain and can't be turned off.
  - [ ] On a page filled to the last line, the mark doesn't overlap any text.
  - [ ] Pages show only note text and the mark: no page numbers, and there's no style picker. (Superseded by M1-T13 on 2026-12-09; don't recheck after T13 merges.)
  - [ ] Put side by side with Apple Notes, Google Keep and Samsung Notes, the page style doesn't copy their layout, colours or icons. Didit confirms with a screenshot.
- Plan:
  - Approach: `drawPage(ctx, page, size, lang)` in `src/render/` draws one page at full resolution (1080 px wide): an off-white background, dark grey Inter text at fixed metrics from `src/layout/metrics.ts`, and the mark ("ditulis di Coret" / "written in Coret" from i18n) small and grey in the reserved bottom-right band. No page numbers, no ruled lines, no yellow header and no app icons, so it reads as a plain note and not Apple Notes, Keep or Samsung Notes. Inter 400 is self-hosted from `@fontsource/inter` (latin and latin-ext woff2 copied into `src/assets/fonts/`, preloaded in `index.html`), and layout waits for `document.fonts.load('400 44px CoretInter')` before each run. The preview re-runs layout and drawing 150 ms after typing stops, reuses one canvas per page, and shrinks them only with CSS. The size picker saves `size` through `src/anon/settings.ts`.
  - Files: `src/render/drawPage.ts`, `src/render/style.ts`, `src/render/drawPage.test.ts`, `src/assets/fonts/`, `src/ui/Preview.tsx`, `src/ui/SizePicker.tsx`, `src/ui/App.tsx`, `src/anon/settings.ts`, `src/i18n/*.json`, `index.html`, `e2e/preview.spec.ts`.
  - Tests: a unit test, with a fake 2D context that records `fillText` calls, checks that on a page filled to the last line no text rectangle intersects the mark band, and that the mark text follows `lang`. E2e checks that the number of preview canvases equals `layout()`'s page count for the sample, the order, that 4:5 is the default, that changing the size changes the canvas aspect and the page count, and that the size is kept after a reload.
  - Didit's style check: Dev attaches 4:5, 1:1 and 9:16 screenshots of the sample to the pull request for Didit to compare.
  - Test command: `npm run check`
  - Risks: Drawing before the font loads gives wrong line breaks, which is why layout awaits the font. iOS limits total canvas memory, so 20+ full-size canvases may be too many. If the WebKit e2e or QA sees blank canvases, draw only visible pages (IntersectionObserver) and redraw on scroll; that's still the same `drawPage` output.

## M1-T6: Exporting images
- Serves: R8, R9, R11, R17
- Depends on: M1-T5
- Acceptance criteria:
  - [ ] Exported images are exactly 1080×1350 (4:5), 1080×1080 (1:1) and 1080×1920 (9:16).
  - [ ] For the sample in all three sizes, each exported image matches its preview page: same page count, line breaks, page breaks, and positions of text and mark.
  - [ ] Every emoji in the emoji list looks the same in the export as in the preview, in WebKit and Chromium.
  - [ ] When making an image fails (simulated), the user sees an error message in the current UI language, the text is kept, and trying again works.
- Plan:
  - Approach: `exportPng(page, size, lang)` draws the page with the same `drawPage` onto a fresh canvas at exactly 1080×1350, 1080×1080 or 1080×1920 and returns `canvas.toBlob('image/png')` wrapped in a promise that rejects on `null`. Export runs one page at a time and releases each canvas (set its width to 0) before the next. Any failure shows a translated error with a retry button, and the text and preview are left alone.
  - Files: `src/render/exportPng.ts`, `src/render/exportPng.test.ts`, `src/ui/ExportError.tsx`, `src/ui/App.tsx`, `src/i18n/*.json`, `e2e/export.spec.ts`.
  - E2e, in both WebKit and Chromium, for the sample in all three sizes and for the emoji list: export every page, decode each blob in the page with `createImageBitmap`, draw it and the matching preview canvas to `ImageData`, and require zero differing pixels plus the exact width and height. Doing the comparison in the browser needs no image-diff library. For the failure, stub `HTMLCanvasElement.prototype.toBlob` to call back `null` once, check the error text in the current language, then retry and get blobs.
  - Test command: `npm run check`
  - Risks: If the preview and export are drawn at different moments with the font in different states, pixels differ, so both await the same font promise. Antialiasing is deterministic within one browser, so require an exact match; if WebKit shows tiny differences, report them rather than loosening the test quietly.

## M1-T7: Share and download
- Serves: R2, R13, R14, R15, R16
- Depends on: M1-T6
- Acceptance criteria:
  - [ ] With empty or whitespace-only text, share and download are disabled and a hint asks the user to write or paste something.
  - [ ] Where the browser can share files and the note has 1 to 20 pages, the share action opens the share sheet with all images in page order.
  - [ ] At exactly 20 pages, share is offered; at 21 pages, share is replaced by download with a message that there are too many images for one post.
  - [ ] Download saves every image, named in page order, for 1 page, 20 pages and 21 pages.
  - [ ] Where the browser can't share files, download is offered with a short explanation.
  - [ ] If the user cancels the share sheet, no error is shown and the text and preview are unchanged.
- Plan:
  - Approach: `src/share/` exposes `canShareFiles()` (true when `navigator.canShare?.({ files: [probe PNG] })` is true), `share(blobs)` and `download(blobs)`. Files are named `coret-01.png`, `coret-02.png` and so on, padded to at least two digits. The UI shows share when `canShareFiles()` and the page count is 1 to `MAX_SHARE_IMAGES`; above that, it shows download and a translated "too many images for one post" message; where files can't be shared, it shows download and a short explanation. With empty or whitespace-only text both actions are disabled with a hint. A share that ends in `AbortError` is ignored; other share errors use the M1-T6 error message. Download creates one object URL and `<a download>` per file, clicked one after another with a short gap (about 200 ms), and revokes each URL afterwards.
  - Files: `src/share/share.ts`, `src/share/share.test.ts`, `src/ui/ShareBar.tsx`, `src/ui/App.tsx`, `src/i18n/*.json`, `e2e/share.spec.ts`. Generate 1-, 20- and 21-page texts in the test by repeating paragraphs of the sample until `layout()` gives the page count you need.
  - E2e stubs `navigator.canShare` and `navigator.share` to record the files and their names, and to throw an `AbortError` for the cancel case. Download uses Playwright's `download` events and counts them and checks names for 1, 20 and 21 pages.
  - Test command: `npm run check`
  - Risks: Chromium may ask for permission for multiple downloads, which Playwright allows by default; real iOS Safari may ask once per file (tech spec open question 2, QA checks in M1-T11). `navigator.share` must be called directly from the tap, so export blobs before showing the share button as ready, or the browser drops the user gesture. On iOS 20 PNGs may be heavy; if QA sees a failure, JPEG needs a decision.

## M1-T8: Alt text
- Serves: R18, R19
- Depends on: M1-T4
- Acceptance criteria:
  - [ ] Each page's preview has a copy button; tapping it puts exactly that page's text on the clipboard.
  - [ ] A page of 1,000 characters or fewer copies in full, with no notice.
  - [ ] A page over 1,000 characters shows a notice, and the copied text is 1,000 characters or fewer and ends at a whole word.
  - [ ] If copying fails (clipboard blocked), the user sees an error message and nothing else changes.
- Plan:
  - Approach: `fitAlt(text, max = ALT_TEXT_MAX)` in `src/alt/` returns `{ text, cut }`. If `text.length <= max` it's returned whole; otherwise it's cut at the last whitespace at or before `max` and trimmed. With no whitespace at all, it's cut at the last grapheme boundary at or before `max`. Length is the JavaScript string length (UTF-16), which is never less than what X counts, so we can't go over X's limit. Each preview page gets a copy button that writes `fitAlt(page.text).text` with `navigator.clipboard.writeText`, shows the translated notice when `cut` is true, and shows a translated error if the write rejects or the clipboard API is missing.
  - Files: `src/alt/fitAlt.ts`, `src/alt/fitAlt.test.ts` (999, 1000 and 1001 characters, a cut that lands mid-word, no spaces, emoji at the boundary), `src/ui/CopyAltButton.tsx`, `src/ui/Preview.tsx`, `src/i18n/*.json`, `e2e/alt.spec.ts` (stub `navigator.clipboard.writeText` to record or to reject; Chromium can also grant clipboard permissions).
  - Test command: `npm run check`
  - Risks: At our font sizes a page probably never passes 1,000 characters, so the cut path is tested through unit tests and a stubbed page. The clipboard needs a secure context (HTTPS or localhost) and a user tap.

## M1-T13: Design pass
- Serves: R10, R12, R26, R27, R28, R29, R30 (decisions/2026-12-09-design-pass-before-launch.md)
- Depends on: M1-T5 to M1-T8 (merged). Built after M1-T9 merges. M1-T11 depends on this task.
- Size: four parts. Tech Lead may split it into smaller tasks if it won't fit one Dev run; the criteria stay the same.
- Product rules, confirmed by Didit on 2026-12-09 (decisions/2026-12-09-design-pass-details.md). The criteria cite them as (P1) to (P6):
  - P1, the mark: the "ditulis di Coret" / "written in Coret" mark stays on every image and can't be removed (R10). The 7-day success count searches for it. The name or handle is added beside it, not instead of it.
  - P2, name or handle: optional. One text field, up to 30 characters, shown on the images exactly as typed (no "@" added). When it's empty, nothing shows in its place.
  - P3, looks: three looks. "Kertas" (warm paper, today's look, the default), "Gelap" (dark) and "Hijau", a bold green chosen by Didit. Names in English: "Paper", "Dark" and "Green". Tech Lead picks the exact shades.
  - P4, auto-fit across pages: every page of one note uses the same text size, so a thread reads evenly. The size is never smaller than today's, so a note that needs several pages today splits exactly as it does today; only notes shorter than a full page get bigger text.
  - P5, page numbers: shown as "1/3" in the footer of every image. A note with only one page shows no page number. Page numbers are not part of the alt text.
  - P6, scope of looks: the look applies to the preview and the exported images only, not the rest of the app's screen.
- Acceptance criteria:
  - Auto-fit type (R27):
    - [ ] With the one-word note "Halo", at each of 4:5, 1:1 and 9:16, the text is visibly larger than the sample's text, stays inside the page margins, and doesn't overlap the footer.
    - [ ] With a note that exactly fills one page at today's size, the result is still one page, at today's size (P4).
    - [ ] With the sample, at each size, the page count and every page break are the same as on `main` before this task (P4). QA records the before and after counts in the run summary.
    - [ ] Every page of a multi-page note uses the same text size (P4).
    - [ ] Typing more text into a short note shrinks the text step by step in the preview, and once it no longer fits on one page at today's size, it splits into two pages. Deleting text reverses this.
    - [ ] At the largest text size, a single word too long for one line (a long URL, say) wraps within the page and never runs off the edge or splits across pages (R7).
    - [ ] Emptying the field shows no pages and the existing empty hint, with no error (R2).
  - Looks (R28):
    - [ ] A look picker offers the looks in P3, with names in Bahasa Indonesia and English following the UI language. "Kertas" is selected on a first visit.
    - [ ] Picking a look changes every preview page at once, and the exported images match the preview in that look, at each size (R8).
    - [ ] The chosen look is still selected after a reload, and after the draft is cleared.
    - [ ] In every look, the note text, the mark, the page number and the name have a contrast ratio of at least 4.5:1 against the background. QA records the measured ratios.
    - [ ] Put side by side with Apple Notes, Google Keep and Samsung Notes, no look copies their layout, colours or icons (R12). Didit confirms from screenshots of every look.
    - [ ] Changing the look doesn't change the page count or page breaks.
  - Footer: page numbers and name (R29):
    - [ ] A three-page note shows "1/3", "2/3" and "3/3" on its pages, in order, in the preview and in the exported images (P5).
    - [ ] A one-page note shows no page number (P5). A 25-page note shows "1/25" to "25/25".
    - [ ] Copied alt text never includes the page number or the name (P5).
    - [ ] With a name typed, for example "Didit 🏀", it appears exactly as typed on every page's footer, with the emoji intact. The mark is still there on every page (P1).
    - [ ] With the name field empty or only spaces, the footer shows only the page number (if any) and the mark, with no leftover symbol or gap where the name would go (P2).
    - [ ] The name field takes no more than 30 characters; extra typing or pasting is cut at 30 (P2). A 30-character name fits on one footer line at every size and doesn't overlap the page number, the mark or the note text.
    - [ ] The name is still there after a reload, and is kept when the draft is cleared. It's stored only on the device, in `coret:settings` (M1-T9's storage rule).
    - [ ] On a page filled to the last line, no footer item overlaps the note text.
  - Preview layout (R30):
    - [ ] On a 1280 px wide desktop window, the preview sits beside the text field, and both are visible without scrolling sideways. (Superseded by M1-T15 on 2026-12-13, decisions/2026-12-13-writing-first-redesign.md; don't recheck after T15 merges.)
    - [ ] On a 360 px wide phone screen, the preview sits directly under the text field, with no sideways scrolling (R23). (Superseded by M1-T15 on 2026-12-13, decisions/2026-12-13-writing-first-redesign.md; don't recheck after T15 merges.)
    - [ ] In both layouts, the size picker, look picker, name field, share and download actions are all reachable, and the copy button still sits next to each page's preview (R18). (Superseded by M1-T15 on 2026-12-13, decisions/2026-12-13-writing-first-redesign.md; don't recheck after T15 merges.)

- Plan (Tech Lead, 2026-12-09). It's split into two PRs so each fits one Dev run. The criteria stay as written. QA checks the auto-fit and footer criteria on PR A, and the looks and preview-layout criteria on PR B.
  - PR A, M1-T13a: auto-fit type, page numbers and name.
    - Auto-fit: add `src/layout/fit.ts` (pure: no DOM, no canvas) with `fitText(text, size, measure)`, which returns `{ pages, fontSize, lineHeight }`. First, run `layout()` at today's size (44/66). With more than one page, return that result unchanged, so every page shares the size and breaks match `main` (P4). With exactly one page, try a fixed list of larger sizes, `[52, 60, 72, 88, 104, 120]` with `lineHeight = round(fontSize * 1.5)`, using a binary search, and keep the largest size that still lays out as one page. A larger size is laid out by passing `layout()` metrics with `lineWidth = baseLineWidth * 44 / fontSize * 0.99` and `linesPerPage = floor((height - PADDING_TOP - MARK_BAND) / lineHeight)`, so the base measurer stays the same and the 1% margin absorbs glyph rounding at big sizes. A size where a long word would have to break inside itself across pages counts as not fitting, because any result over one page is rejected (R7). An empty text returns `[]` (R2).
    - Drawing: `drawPage` takes a `typography: { fontSize, lineHeight }` argument instead of reading `PAGE_METRICS[size].fontSize`, and `lineTop` takes the line height. `Preview.tsx` calls `fitText` once per text and size change and passes the same result to the preview canvases and to `exportPng.ts`, so the images match the preview (R8). Alt text keeps using `page.text`, so nothing in it changes (P5).
    - Footer, inside today's `MARK_BAND` so it never touches the note text: the page number "1/3" sits on the left at `paddingX`, only when there is more than one page (P5). The name and mark sit on the right, drawn as `name · mark` when the trimmed name isn't empty and as only `mark` when it is, so nothing is left over (P2, P1). The footer starts at 26 px. If the page number, a 40 px gap and the right side together are wider than `width - 2 * paddingX`, it steps down 1 px at a time, measured with the real canvas `measureText`, until the footer fits. There is no minimum size (changed 2026-12-10 after QA failed #39: with the old 20 px floor, a name of 30 wide emoji such as 🏀 or 👨‍👩‍👧‍👦 was drawn over the page number and past the left margin). The name is never cut, wrapped or changed, so P2 holds and only its size changes. On a one-page note the page number takes no space, and the same rule keeps the name and mark inside the margins. Fix for #39: remove `FOOTER_MIN_FONT_SIZE` from `src/render/footer.ts`, and loop down while the footer is too wide. In `footer.test.ts`, drop the `if (f.fontSize > FOOTER_MIN_FONT_SIZE)` guard, so the width check always runs. Add cases for 30 × 🏀, 30 × 👨‍👩‍👧‍👦 and 30 × W, with and without a page number, at every size, in ID and EN. Add an e2e check in `e2e/design.spec.ts`: with 30 × 🏀 on a 3-page note, the footer's leftmost ink is at or right of x = 96, and on the last page the page number's ink and the name's ink don't overlap, in both browsers and at every size. Put the footer layout in a pure helper, `src/render/footer.ts`, so it can be unit-tested with a fake measurer.
    - Name setting: add `name: string` to `Settings` in `src/anon/settings.ts`, defaulting to `''`, and keep `v: 1` (missing fields fall back as they do today). Cap it at 30 graphemes with a local `Intl.Segmenter` helper inside `src/anon/` (that folder can't import from `src/layout/`). The cap applies on load and in the field's `onChange`, so typing or pasting beyond 30 is cut (P2). Clearing the draft leaves `coret:settings` alone, as it does today. New `src/ui/NameField.tsx` is a labelled text input, with label and placeholder strings in `src/i18n/id.json` and `src/i18n/en.json`.
    - Files: `src/layout/fit.ts` (+ `fit.test.ts`), `src/layout/metrics.ts` (export the base constants and the size list), `src/render/drawPage.ts` (+ test), `src/render/footer.ts` (+ `footer.test.ts`), `src/render/exportPng.ts`, `src/anon/settings.ts` (+ test), `src/ui/NameField.tsx`, `src/ui/Preview.tsx`, `src/ui/App.tsx`, `src/i18n/*.json`, and `e2e/design.spec.ts` (new).
    - Tests: unit tests for "Halo" at each size picking the largest size, a note that exactly fills one page staying at 44, the sample's page breaks matching a fixture taken from `main` before the change, a long URL at the top size, footer widths for 30 × "W" and 30 wide emoji at every size, and a 30-grapheme cap that counts emoji as one. E2e tests for "1/3"…"3/3" in exported PNG file names or canvas data, no page number on one page, the name surviving a reload and a draft clear, and copied alt text never containing the page number or the name.
  - PR B, M1-T13b: looks and preview layout (after PR A merges).
    - Looks: new `src/render/looks.ts` exports `LOOKS: Record<'kertas' | 'gelap' | 'hijau', { background, text, muted }>`, and `drawPage` takes the look. The shades, with contrast measured against the background:
      - Kertas: background `#fbfaf7`, text `#2b2b2b` (13.6:1), muted `#6b675f` (5.4:1). Today's mark colour, `#8f8b82`, is only 3.25:1, which fails the new 4.5:1 rule, so the mark gets darker even in the default look.
      - Gelap: background `#191a17`, text `#ecebe6` (14.6:1), muted `#a9a79f` (7.3:1). It's a warm near-black, not the iOS system dark grey.
      - Hijau: background `#0f5c3a`, text `#ffffff` (8.0:1), muted `#cfe6d8` (6.1:1). It's a deep bottle green, unlike Keep's pastel note colours.
      The muted colour is used for the mark, the page number and the name. Add a unit test that computes the WCAG ratio of every pair and fails under 4.5.
    - Look setting: add `look`, defaulting to `'kertas'`, to `Settings`, with unknown values falling back to the default. New `src/ui/LookPicker.tsx` uses the same pattern as `SizePicker.tsx` (`aria-pressed` buttons, each with a small swatch), with strings `look.kertas`/`look.gelap`/`look.hijau` that read "Kertas/Gelap/Hijau" in ID and "Paper/Dark/Green" in EN. Looks change only colours, never font or metrics, so page breaks can't move. The app's own screen keeps its current colours (P6).
    - Preview layout: in `src/ui/app.css`, at `min-width: 960px`, `.page` becomes a two-column grid with the editor and controls on the left and the preview on the right. The preview column is `position: sticky; top: 0; max-height: 100vh; overflow-y: auto`. Below 960 px it stays one column, with the preview directly under the field, as today. No sideways scroll at 360 px (R23). The copy button stays inside each page's block (R18).
    - Files: `src/render/looks.ts` (+ `looks.test.ts`), `src/render/drawPage.ts`, `src/render/exportPng.ts`, `src/render/style.ts` (colours move to `looks.ts`; update the header comment, which still says "no page numbers"), `src/anon/settings.ts` (+ test), `src/ui/LookPicker.tsx`, `src/ui/App.tsx`, `src/ui/Preview.tsx`, `src/ui/app.css`, `src/i18n/*.json`, and `e2e/design.spec.ts` (looks, reload, 1280 px and 360 px layout checks).
  - Fonts: Inter 400, already self-hosted, is the only font. No new weights or files and nothing from a font CDN, so T9's CSP (`font-src 'self'`) holds as written.
  - Test command: `npm run check` for each PR.
  - Risks:
    1. Speed: auto-fit adds up to 3 extra `layout()` runs, but only for one-page notes, which are cheap. Long notes skip it. T10 measures after T13 as planned.
    2. Big glyphs can render slightly wider than the scaled width. The 1% margin covers it, and the "Halo" and URL e2e tests check that the text stays inside the margins in both browsers.
    3. The footer width depends on the device's emoji font. With no minimum size, the footer always fits, however wide the emoji are. Very wide names come out small (about 17 to 19 px for 30 basketballs), which is acceptable for this rare case. T11 checks it on the real iPhone.
    4. The Kertas mark colour change is visible to anyone comparing with today's images. It's needed for 4.5:1.
    5. PR B touches `drawPage` again after PR A. Build B on `main` once A merges, never stacked on A's branch (Dev's lesson from #19/#23).
  - Follow-up fix, mobile spacing (Tech Lead, 2026-12-11). Didit found that on mobile the control rows are stacked with no space between them, and asked for a fix on PR #61 before the merge.
    - Cause: on PR #61 at `1299ed3`, the controls (clear button, size picker, look picker, name field, preview) are children of `#app`, which is a plain block. `.page`'s `gap: 12px` spaces only `.page`'s own children. At 960 px and wider, `#app` uses `display: contents`, so the controls join `.page`'s grid and get its 12 px row gap. Measured gaps between the control rows: 0 px at 360 px and 959 px, and 12 px at 1280 px.
    - Approach: in `src/ui/app.css`, below 960 px, make `#app` a column flex container with `gap: 12px`, the same spacing the desktop layout already has: `@media (max-width: 959.98px) { #app { display: flex; flex-direction: column; gap: 12px; } }`. This puts 12 px between the clear button, size picker, look picker, name field, preview (whose first row is the download or share button) and the privacy note. Keep the existing `@media (min-width: 960px) { #app { display: contents; } }` rule as it is, so the desktop layout doesn't change. Change no markup, colours or looks.
    - Done when: at 360 px and 959 px, each gap between the bottom of one control row and the top of the next (clear button, size picker, look picker, name field, preview) is 12 px, give or take 1 px, and there's no sideways scroll at 360 px. At 1280 px and 960 px, the two-column layout and its 12 px gaps are the same as on `1299ed3`. Every existing check still passes.
    - Files: `src/ui/app.css`, and `e2e/design.spec.ts` (new spacing checks at 360 px and 959 px that measure the gaps between those rows, plus a check at 1280 px that the gaps are still 12 px).
    - Test command: `npm run check`
    - Risks: a `#app { display: flex }` rule outside the media query would override `display: contents` and break the desktop grid, so keep it inside `max-width: 959.98px`. Attach 360 px and 1280 px screenshots to PR #61 for Didit to compare.

## M1-T9: Privacy check
- Serves: R20, R21
- Depends on: M1-T7, M1-T8
- Acceptance criteria:
  - [ ] An automated test types the sample, previews, exports, downloads and copies alt text, and no network request contains any part of the sample (checked with every 10-character run of the text).
  - [ ] The site makes no request to any origin other than its own.
  - [ ] After that flow, the browser's storage for the site holds only the draft and the settings.
- Plan:
  - Approach: Lock privacy in three layers. First, a Content-Security-Policy as a meta tag in `index.html` and in `public/_headers` under a `/*` rule: `default-src 'self'; connect-src 'none'; img-src 'self' blob: data:; style-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'`. The `_headers` version adds `; frame-ancestors 'none'`, which only works as a header, and two more headers, `Referrer-Policy: no-referrer` and `X-Content-Type-Options: nosniff`. Netlify applies this file in M1-T12. Second, ESLint `no-restricted-globals` and `no-restricted-properties` for `fetch`, `XMLHttpRequest`, `navigator.sendBeacon` and `WebSocket` in `src/`. Third, an e2e test against the production build that records every request (URL, headers and body) during the full flow: type the sample, wait for the preview, export, download, copy alt text. It checks every 10-character run of the sample against each request (URL-decoded too), checks that every request's origin is the site's own, and checks that `localStorage` keys are only `coret:draft` and `coret:settings`.
  - Files: `index.html`, `public/_headers`, `eslint.config.js`, `e2e/privacy.spec.ts`.
  - Test command: `npm run check`
  - Risks: `blob:` URLs for downloads are local and are excluded from the origin check by scheme, not by an allow-list of hosts. Make sure the CSP doesn't block Vite's built module script or the self-hosted font; the e2e tests from earlier tasks would catch it.

## M1-T10: Speed
- Serves: R24
- Depends on: M1-T7
- Acceptance criteria:
  - [ ] Lighthouse mobile performance is 90 or more on the production build, under the conditions in the tech spec.
  - [ ] With the app's script slowed per the tech spec, the user can type in the field before the script finishes loading, and that text is kept once it loads.
- Plan:
  - Approach: Add `npm run perf` as `scripts/perf.mjs`: build, serve `dist/` with `vite preview`, run the Lighthouse CLI (dev dependency) with Lighthouse's default mobile settings against Playwright's Chromium (`CHROME_PATH`), print the score and exit non-zero below 90. Add an e2e test, Chromium only (it needs CDP for CPU throttling): set 4× CPU throttling, hold back the app's JS bundle for about 3 seconds with `page.route`, type into the textarea before the bundle is released, then release it and check the text is still in the field and ends up in the saved draft. Then fix whatever keeps the score under 90; likely suspects are font preloading, too much JS and render-blocking CSS.
  - Files: `scripts/perf.mjs`, `package.json` (scripts and the `lighthouse` dev dependency), `e2e/first-input.spec.ts`, plus `index.html` or `vite.config.ts` only if the score needs fixes.
  - Test command: `npm run perf && npm run check`
  - Risks: Lighthouse scores vary by a few points between runs. Run it three times and use the median, and put all three scores in the pull request. Lighthouse needs Chrome's system libraries on the box, which `npx playwright install --with-deps chromium` provides.
  - Fix after QA FAIL (runs/2026-12-11-qa-3.md): `npm run perf` must never measure a page that isn't Coret's build.
    1. In `scripts/perf.mjs`, `waitForServer()` fails if `vite preview` has exited, checking both before and after each fetch. It accepts a response only if the HTML is Coret's: `<textarea id="note"` is present, and the title Vite built into `dist/index.html` matches. Read the expected marker from `dist/index.html` so it can't drift.
    2. Before Lighthouse starts, check once more that `vite preview` is still running. If it has exited, print why (for example "Port 4174 is already in use") and exit 1.
    3. The port comes from `PERF_PORT` (default 4174) so two runs on the shared box can use different ports. Print the port that was used.
    4. No new test file. In the PR, paste QA's repro (another server on the port, then `npm run perf` exits 1 with a clear message) and a normal run with three scores.
    - Test command: `npm run perf && npm run check`, plus the QA repro above.

## M1-T11: Real-phone check
- Serves: R3, R11, R13, R18, R19, R25
- Depends on: M1-T9, M1-T10, M1-T13, M1-T15 (Didit, 2026-12-13: the rest of T11 waits for the redesign; checks already passed on 1b99eb3 are rerun on the build with T15, since T12 needs T11 to pass on the commit that launches; decisions/2026-12-13-writing-first-redesign.md), and Didit's Netlify address, coret-app.netlify.app (T11 runs on the production build, with T13's design)
- Owner: QA, with Didit holding the phones
- Deferred: Didit moved the three 20-page checks (sharing 20 images, 20 pages at 9:16, typing with 20 pages) to M1-T14 on 2026-12-12 (decisions/2026-12-12-defer-20-page-checks.md). T11 is judged on its remaining criteria.
- Devices: Didit's iPhone 13 with Safari (decisions/2026-12-07-test-devices.md). The Android criteria below are reported as not run until an Android phone is available, never as passed.
- Acceptance criteria:
  - [ ] On Didit's iPhone (Safari) and Android phone (Chrome), every emoji in the emoji list looks the same in the export as in the preview. Phone models and OS versions are written in the QA run summary.
  - [ ] ~~Sharing 20 images opens X's compose screen with all 20 images in order, on both phones.~~ Deferred by Didit on 2026-12-12 to M1-T14 (decisions/2026-12-12-defer-20-page-checks.md); not judged in this task.
  - [ ] Paste-to-share for the sample, from tapping the empty field with the sample on the clipboard to X's compose screen showing all images, has a median under 10 seconds over 5 runs on each phone.
  - [ ] Draft survives a quick tab close (iPhone 13, Safari, normal tab): type a new line ending in a unique word, then within 1 second close the tab from the tab switcher. Open the site in a new tab: the field shows the full text, including the unique word. Repeat 3 times; it passes only if all 3 keep the text.
  - [ ] Draft in a private tab (iPhone 13, Safari, private browsing): typing, the preview and the clear action work with no error shown. Reloading the same private tab shows the typed text if Safari kept it, or an empty field, with no error either way. After closing every private tab and opening the site in a new private tab, the field is empty. The draft typed in private never appears in a normal tab.
  - [ ] ~~20 pages at 9:16 (iPhone 13, Safari, normal tab): choose the 9:16 size and paste text long enough to split into exactly 20 pages (QA records the text used in the run summary). Scroll through the preview: all 20 pages show their text, none is blank or white, and Safari does not reload the page or show "A problem repeatedly occurred". Then share or download the 20 images: all 20 arrive, in order, and none is blank. Repeat once after switching sizes from 4:5 to 9:16 with the text already in place.~~ Deferred by Didit on 2026-12-12 to M1-T14 (decisions/2026-12-12-defer-20-page-checks.md); not judged in this task.
  - [ ] ~~Typing with 20 pages at 9:16 (iPhone 13, Safari): with the 20-page text from the check above in place, put the cursor at the end of page 1 and type the line "Coba ketik cepat 1234567890" three times, pausing about 2 seconds between lines so the preview redraws. Every character appears in the field, in order, with none dropped or doubled, the field never stops responding, and after the last pause the preview shows the new text on the right page. QA screen-records the run at 60 fps and checks every key tap: no character takes more than 100 ms (6 frames) from the tap to appearing in the field (decisions/2026-12-07-typing-delay-limit.md). The run summary records the longest gap seen. One tap over 100 ms fails the check.~~ Deferred by Didit on 2026-12-12 to M1-T14 (decisions/2026-12-12-defer-20-page-checks.md); not judged in this task.
  - [ ] Alt text into X (iPhone 13, Safari, then the X app or x.com): paste the sample, tap the copy button next to page 1, and the page confirms the copy. Attach page 1's image to an X post, open its alt text field, and paste: the field holds exactly page 1's text, with line breaks and emoji intact and nothing extra. Repeat for the last page. With a page whose text is over 1,000 characters (QA records the text used), the page shows the too-long notice, and the pasted alt text fits in X's field, ending on a whole word.
  - [ ] Privacy header on the live site (any computer, no phone needed): `curl -sI https://<Netlify address>/` returns a `content-security-policy` header whose value contains `connect-src 'none'` (decisions/2026-12-09-live-privacy-check.md). A missing header, or a policy without `connect-src 'none'`, fails the check, and launch waits for a fix. QA pastes the header line into the run summary and reruns this check if the site redeploys before Didit's launch post.
- Plan:
  - Approach: Manual check by QA with Didit holding the phones. Didit hosts a build of `main` after M1-T9 and M1-T10 merge (Dev never deploys) on Netlify (decisions/2026-12-08-hosting.md), and shares the URL. QA writes a step-by-step script into the run summary: open the URL; check every emoji in the emoji list in the preview and in the exported image; share the 20-page text into X and check order; then time paste-to-share five times per phone, from tapping the empty field to X's compose screen showing all images, using the phone's screen recording to read the times off. Record phone models and OS versions.
  - Files: none in `src/`. QA's run summary in `.factory/runs/` and any lessons.
  - Test command: `npm run check` on the commit that's hosted, then the manual script.
  - Risks: If X takes fewer than 20 images, bring it to Didit; lowering `MAX_SHARE_IMAGES` is a one-line change. If iOS fails with 20 PNGs, it needs a JPEG decision. Blocked until Didit answers Q6 (which phones) and hosts the build.

## M1-T12: Launch
- Serves: launch day (PRD "Launch day"; decisions/2026-12-07-launch-after-m1.md)
- Depends on: M1-T15 merged and deployed (Didit, 2026-12-13, decisions/2026-12-13-writing-first-redesign.md), and every non-deferred M1-T11 criterion passing on Didit's Netlify address; M1-T14 (the deferred 20-page checks) is not required (decisions/2026-12-12-launch-without-20-page-checks.md)
- Owner: Didit posts; QA confirms T11 and records the post
- Hosting is done: Didit deployed to Netlify on 2026-12-08, and no hosting work is in this task.
- Didit's steps:
  1. Post the Netlify address in the Coret group, and hold the iPhone 13 for QA's M1-T11 check on it.
  2. Once Boss says M1-T11's non-deferred criteria have passed, post the link on X from @kotakmakan, then post the link to your X post in the Coret group. The date of that post is launch day, and the PRD's 7-day count starts from it.
- Acceptance criteria:
  - [ ] Every non-deferred M1-T11 criterion passes on the Netlify address, with the Android criteria reported as not run. M1-T14 is not required for launch (decisions/2026-12-12-launch-without-20-page-checks.md). The commit live when Didit posts is the one M1-T11 passed on. If anything is redeployed after T11 passes, QA reruns T11 before the post.
  - [ ] Didit's X post contains the Netlify address, and the post's link and date are recorded in the QA run summary for this task.
- Plan:
  - Host: Netlify, already set up and serving the site, per Didit on 2026-12-08 (`.factory/decisions/2026-12-08-hosting.md`). No hosting or config work: no `netlify.toml` and no `_redirects`.
  - Privacy header: Netlify applies `dist/_headers` with no config, so the CSP and extra headers from M1-T9's `public/_headers` reach the live site once T9 merges and Netlify redeploys. The meta tag in `index.html` stays as a backup.
  - QA check on the live address (Didit reversed the skip on 2026-12-09): `curl -sI https://<address>/` returns `content-security-policy` containing `connect-src 'none'`. Then rerun `e2e/privacy.spec.ts` with `baseURL` set to the live address. This needs M1-T9 merged and deployed first.
  - Known and accepted: a mistyped path shows Netlify's own 404 page. Didit chose no redirect rule for now.
  - Risks: every push to `main` redeploys, so a merge after T11 passes means running T11 again. Didit can lock a deploy in Netlify for the launch window if he wants.

## M1-T14: Deferred 20-page phone checks
- Serves: R13 (moved from M1-T11; decisions/2026-12-12-defer-20-page-checks.md)
- Depends on: M1-T13 and Didit's Netlify address, coret-app.netlify.app (runs on the production build, like M1-T11)
- Owner: QA, with Didit holding the phones
- Devices: Didit's iPhone 13 with Safari (decisions/2026-12-07-test-devices.md). The Android criteria below are reported as not run until an Android phone is available, never as passed.
- Acceptance criteria (copied word for word from M1-T11, where Didit deferred them on 2026-12-12):
  - [ ] Sharing 20 images opens X's compose screen with all 20 images in order, on both phones.
  - [ ] 20 pages at 9:16 (iPhone 13, Safari, normal tab): choose the 9:16 size and paste text long enough to split into exactly 20 pages (QA records the text used in the run summary). Scroll through the preview: all 20 pages show their text, none is blank or white, and Safari does not reload the page or show "A problem repeatedly occurred". Then share or download the 20 images: all 20 arrive, in order, and none is blank. Repeat once after switching sizes from 4:5 to 9:16 with the text already in place.
  - [ ] Typing with 20 pages at 9:16 (iPhone 13, Safari): with the 20-page text from the check above in place, put the cursor at the end of page 1 and type the line "Coba ketik cepat 1234567890" three times, pausing about 2 seconds between lines so the preview redraws. Every character appears in the field, in order, with none dropped or doubled, the field never stops responding, and after the last pause the preview shows the new text on the right page. QA screen-records the run at 60 fps and checks every key tap: no character takes more than 100 ms (6 frames) from the tap to appearing in the field (decisions/2026-12-07-typing-delay-limit.md). The run summary records the longest gap seen. One tap over 100 ms fails the check.
- Plan: (Tech Lead fills this in; M1-T11's plan and QA's 20-page text and script from the M1-T11 run can be reused.)

## M1-T15: Writing-first redesign
- Serves: R1, R4, R18, R22, R23, R30 (R30 amended 2026-12-13). Asked by Didit in the Coret group, 2026-12-12, 9:09 PM WIB: "make the design more minimalist, emphasizing on the actual writing experience, make the options to choose theme and image size lesser priority. think of the experience of using notion to write"
- Depends on: M1-T13 (merged). M1-T11's remaining checks and M1-T12 wait for this task.
- Product rules, confirmed by Didit on 2026-12-13 (decisions/2026-12-13-writing-first-redesign.md). The criteria cite them as (W1) to (W6):
  - W1, writing screen: shows only the text field. One "Pratinjau & bagikan" / "Preview & share" button opens a preview view with the pages, size, look, name, share, download and the copy buttons. A back action returns to the field.
  - W2, menu: one small menu on the writing screen holds the language toggle and "Kosongkan catatan" (the clear action).
  - W3, page count: a quiet page count, such as "3 halaman" / "3 pages", shows on the writing screen while writing.
  - W4, desktop: the text sits in one centred column of readable width.
  - W5, empty screen: the placeholder is "Tuangkan pikiranmu di sini" (Didit's exact words). Nothing else shows besides the menu, the page count rule in W3 and the button in W1. English placeholder: "Pour your thoughts here" (PM's translation; Didit can change it).
  - W6, order: the rest of M1-T11 and the launch (M1-T12) wait for this task.
- Relation to other tasks: builds on M1-T13. Looks, auto-fit, page numbers, the name and the mark (P1 to P6) are unchanged; only where controls live and what the writing screen shows change. It replaces M1-T13's preview-layout criteria and the old PRD R30 (both marked), and M1-T2's toggle now lives in the menu (W2).
- Acceptance criteria:
  - First load, empty (360×780 phone and 1280×800 desktop, first visit, no saved draft):
    - [ ] The screen shows the text field with the placeholder "Tuangkan pikiranmu di sini" (or "Pour your thoughts here" in English), the menu button (W2) and the "Pratinjau & bagikan" button (W1), and nothing else: no pages, no size, look, name or language control, no title or tagline (W5). No login, sign-up or account prompt appears (R1).
    - [ ] With empty or whitespace-only text, the "Pratinjau & bagikan" button is disabled, and a hint asks the user to write or paste something (as in M1-T7). No page count shows, or it shows 0; it never shows a wrong number.
    - [ ] On desktop, the cursor is in the field on load and typing starts at once. On the phone, one tap anywhere in the empty writing area puts the cursor in the field.
    - [ ] At 1280 px, the text column is centred and clearly narrower than the window, and a long line wraps inside it (W4). At 360 px there's no sideways scroll (R23).
  - With text on the writing screen:
    - [ ] Pasting the sample shows all of it in the field with blank lines kept, and no page images show on the writing screen (W1).
    - [ ] The page count (W3) shows the same number of pages the preview view shows, for the sample, for a one-page note, and after the text changes (once the user stops typing). It uses the current language.
    - [ ] The page count and buttons are quieter than the text: smaller or lighter, yet with contrast of 4.5:1 or more against the background.
  - Preview view and controls, counting taps from the writing screen with text in it:
    - [ ] One tap on "Pratinjau & bagikan" opens the preview view with every page in order, and the size picker, look picker, name field, share or download action, and a copy button next to each page (R18).
    - [ ] Size, look and name are each reached in at most 2 taps, and share or download opens in at most 2 taps. Changing size, look or name updates the pages as today.
    - [ ] The back action returns to the writing screen with the same text and the cursor where it was. Opening and closing the preview view never changes the text.
    - [ ] The language toggle and "Kosongkan catatan" are each reached in at most 2 taps through the menu (W2). Switching language keeps the typed text and changes every string, including the placeholder and page count (R22). "Kosongkan catatan" still empties the field and removes the saved draft (R3). Closing the menu without choosing anything changes nothing.
    - [ ] Size, look, name and language are still remembered after a reload (R4).
  - Phone with the keyboard open (iPhone 13 Safari, checked in the rest of M1-T11; Playwright WebKit at 390×844 for the automated part):
    - [ ] Typing at the end of the sample, the line being typed stays visible above the keyboard, and no button, menu or page count covers it.
    - [ ] The page doesn't jump or scroll sideways while typing, and every typed character appears in order.
  - Nothing lost:
    - [ ] Every automated check from M1-T1 to M1-T10 and M1-T13 still passes, updated only where a control moved: draft saving and restore, page splitting with the 600-word sample, export, share at 20 pages, download at 21 with the too-many-images message, alt text copy and the too-long notice, the copy-failure message, share-sheet cancel, privacy (no request carries note text, no other origin, storage holds only the draft and settings), looks contrast of 4.5:1 or more, auto-fit and footer.
    - [ ] Text typed before the script finishes loading is kept (M1-T10), and Lighthouse mobile performance is still 90 or more.
    - [ ] Every new string (placeholder, button label, menu items, page count, back action) exists in both languages, and the parity test passes (R22).
    - [ ] Didit approves screenshots attached to the pull request: the writing screen empty and with the sample, the open menu, and the preview view, each at 360 px and 1280 px.
- Plan (Tech Lead, 2026-12-13). Two Dev runs, one pull request each, in order: M1-T15a then M1-T15b. Structure and the view switch are in decisions/2026-12-13-writing-preview-views.md.
  - Approach: one page with two views, no router and no new dependency. The writing view is the existing static `textarea#note` from index.html (it stays plain HTML and stays the first thing in `<main>`, so M1-T10's first input is untouched), plus one quiet top bar rendered by React: page count on the left, then the menu button and "Pratinjau & bagikan" on the right. The bar sits at the top, not the bottom, so the iPhone keyboard can never cover it and it never covers the line being typed. The preview view is the existing size picker, look picker, name field, `Preview` (pages, share bar, copy buttons) and the privacy line, moved into one `<section>` with a back button. `App` holds `view: 'write' | 'preview'`; the hidden view gets the `hidden` attribute (never unmounted). `Preview` stays mounted while hidden, so layout and PNG export keep running exactly as today (share must still happen inside the tap), and it reports `pages.length` up through a new `onPageCount` prop; the page count in the bar reads that number, so it always equals what the preview shows. Opening the preview calls `history.pushState({ view: 'preview' }, '')`; the back button calls `history.back()`; a `popstate` listener sets the view, so the phone's own back gesture also returns to writing instead of leaving the site.
  - Writing view details:
    - Remove the visible header: `.title`, `.tagline` and `#lang-root` go. Keep `<title>`, the meta description and the `<label for="note">` (visually hidden). Add `autofocus` to the textarea (desktop cursor on load; iOS ignores it, which is fine).
    - The textarea fills the rest of the viewport (`min-height: calc(100dvh - <bar height>)`, with a `100vh` fallback line before it), so one tap anywhere in the empty area lands in the field. No border or box: the field reads as a page.
    - W4: `.note` gets `max-width: 42rem; margin-inline: auto; width: 100%` with side padding at 360 px; the bar uses the same column width so its edges line up with the text. No horizontal scroll at 360 px.
    - Empty or whitespace-only text: the button uses `aria-disabled="true"` (not `disabled`, so a tap still works) and looks dimmed; tapping it doesn't open the preview, shows the existing M1-T7 hint next to the button (role="status") and puts the cursor in the field. The hint hides again on the next input. The page count is not rendered at 0.
    - Placeholder strings: `note.placeholder` becomes "Tuangkan pikiranmu di sini" (id) and "Pour your thoughts here" (en), exactly, with no trailing ellipsis.
  - Menu (W2): new `src/ui/Menu.tsx`, a button (`aria-haspopup="menu"`, `aria-expanded`, label "Menu" in both files) that opens a small panel holding the existing `LangToggle` and `ClearButton`. Escape, a tap outside or choosing an action closes it, and focus returns to the menu button (or to the field after "Kosongkan catatan", as today). Built with plain React state and a document `pointerdown` listener; no popover library. `#lang-root` and the `createPortal` in `App.tsx` go away.
  - Page count (W3): `src/i18n/index.ts` gets `pageCount(n: number): string`, using new keys `count.pages.one` and `count.pages.other` with a `{n}` placeholder ("{n} halaman" for both in id; "1 page" / "{n} pages" in en). It follows the language like every other string. Styled smaller and lighter than the note, but every bar text and icon must keep 4.5:1 or more against the background (check with the existing contrast helper used by the looks tests).
  - Preview view: back button at the top ("Kembali ke tulisan" / "Back to writing"), then size, look, name, the share bar, the pages with their copy buttons, then the privacy line. On open, scroll the view to the top and move focus to the back button; on back, focus the textarea and restore the saved `selectionStart`/`selectionEnd` (store them on open). Never write to the textarea when switching views.
  - Files to change: `index.html`, `src/ui/App.tsx`, `src/ui/app.css`, `src/ui/Preview.tsx` (add `onPageCount`), `src/ui/LangToggle.tsx` and `src/ui/ClearButton.tsx` (only if needed to sit in the menu), `src/i18n/id.json`, `src/i18n/en.json`, `src/i18n/index.ts` (+ `i18n.test.ts`), and the e2e specs that touch moved controls (`alt`, `design`, `export`, `first-input`, `language`, `preview`, `writing`, `share`, `draft`). Files to create: `src/ui/Menu.tsx`, `src/ui/WritingBar.tsx`, `src/ui/PreviewView.tsx`, `e2e/helpers.ts` (`openPreview(page)`, `backToWriting(page)`, `openMenu(page)`), `e2e/writing-first.spec.ts`.
  - M1-T15a (Dev run 1): the two views, the history-based back, the menu, moving every control, the new placeholder, the removed header, the disabled-button hint, and `e2e/helpers.ts`. Update existing e2e specs only by adding `openPreview`/`openMenu` calls where a control moved; no assertion may be weakened or deleted (say in the PR description which lines changed and why). New tests in `e2e/writing-first.spec.ts`: empty first load at 360×780 and 1280×800 shows only the field with the exact placeholder, the menu button and the preview button (assert no size/look/name/lang control and no visible heading); preview button is `aria-disabled` when empty and a tap shows the hint; open, change look, back keeps the text byte-for-byte and the caret position; the phone back (`page.goBack()`) returns to writing; the menu reaches language and clear in 2 taps; Escape and outside tap close the menu without changes; settings survive a reload.
  - M1-T15b (Dev run 2, after T15a merges): the page count, the desktop column, keyboard and contrast polish, and the screenshots. New tests: the page count equals `data-page-count` on `.preview` for the 600-word sample, for a one-page note and after an edit, in both languages, and is absent when empty; at 1280 px the textarea's width is at most 760 px and it is centred (left and right gaps differ by 2 px or less), and a long line wraps; at 360 px `document.documentElement.scrollWidth <= 360`; WebKit 390×844: focus the end of the sample, type 40 characters, and assert the caret line's rect is not overlapped by the bar or menu, and that `window.scrollX` stays 0; contrast of the page count, the hint and the bar buttons is 4.5:1 or more. Attach the 8 screenshots M1-T15 asks for (empty, with the sample, menu open, preview view; each at 360 and 1280) to the PR for Didit.
  - M1-T15b also fixes these four points from the T15a review (PR #77, run 2026-12-13-tech-lead-2):
    1. Layout shift: React adds the writing bar above the note after load, which gives a CLS of 0.059 and makes the field jump under early typing. Reserve the bar's height in static CSS (for example, padding on `.page` that the bar fills). Add a test that `textarea#note`'s top is the same before and after the app mounts (within 1 px), and check that the Lighthouse CLS is back near 0.
    2. Menu semantics: drop `aria-haspopup="menu"`. The menu button is a disclosure button with `aria-expanded` and `aria-controls` only. No menuitem roles and no arrow-key handling.
    3. Forward to the preview: on `popstate`, if the state asks for the preview but the note has no text, stay on writing and call `history.replaceState(null, '')`. Add an e2e test that clears the note, goes back, then goes forward.
    4. Focus order: if the bar moves before the note in the HTML, the textarea must stay static, and `first-input.spec.ts` must pass unchanged.
  - Test command (both runs): `npm run check && npm run perf` (perf must stay 90 or more; run it on a free port with `PERF_PORT` if 4174 is busy).
  - Risks and things to watch:
    1. First input (M1-T10): the textarea must stay static HTML before the script tag runs; don't wrap it in anything React renders, and don't hide `<main>` until React mounts. `first-input.spec.ts` must pass unchanged in its assertions.
    2. Hidden preview cost: export still runs while writing, as it does today. If typing gets janky on the iPhone, don't stop export (share needs ready blobs); tell Tech Lead instead.
    3. `history.pushState` on open: reloading while the preview is open must land on the writing view (ignore `history.state` on first load and call `history.replaceState(null, '')`), and opening twice must not stack two entries.
    4. iOS keyboard: no `position: fixed` bottom elements; the bar is in normal flow or `position: sticky; top: 0`. Check `100dvh` in WebKit; keep the `100vh` fallback.
    5. Row gaps (L-2026-12-11-01): measure gaps between the bar items and between the preview-view controls at 360 px and 1280 px, not only on desktop.
    6. Privacy and CSP: no new origins, no inline scripts or styles that the CSP blocks, nothing new in storage (the view is not saved; a reload opens writing).
    7. Accessibility: the menu panel and the preview view are keyboard-reachable, Escape closes the menu, focus moves as described above, and every new string is in both JSON files (parity test).
