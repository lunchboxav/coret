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
| R10, R12, R26 | T5 |
| R11 | T6, T11 |
| R13 | T7, T11 |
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
  - [ ] A visible toggle switches every UI string between Bahasa Indonesia and English without reloading or losing typed text.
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
  - [ ] Pages show only note text and the mark: no page numbers, and there's no style picker.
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

## M1-T9: Privacy check
- Serves: R20, R21
- Depends on: M1-T7, M1-T8
- Acceptance criteria:
  - [ ] An automated test types the sample, previews, exports, downloads and copies alt text, and no network request contains any part of the sample (checked with every 10-character run of the text).
  - [ ] The site makes no request to any origin other than its own.
  - [ ] After that flow, the browser's storage for the site holds only the draft and the settings.
- Plan:
  - Approach: Lock privacy in three layers. First, a Content-Security-Policy as a meta tag in `index.html` and in `public/_headers` under a `/*` rule: `default-src 'self'; connect-src 'none'; img-src 'self' blob: data:; style-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'`. The `_headers` version adds `; frame-ancestors 'none'`, which only works as a header, and two more headers, `Referrer-Policy: no-referrer` and `X-Content-Type-Options: nosniff`. Cloudflare Pages applies this file in M1-T12. Second, ESLint `no-restricted-globals` and `no-restricted-properties` for `fetch`, `XMLHttpRequest`, `navigator.sendBeacon` and `WebSocket` in `src/`. Third, an e2e test against the production build that records every request (URL, headers and body) during the full flow: type the sample, wait for the preview, export, download, copy alt text. It checks every 10-character run of the sample against each request (URL-decoded too), checks that every request's origin is the site's own, and checks that `localStorage` keys are only `coret:draft` and `coret:settings`.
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

## M1-T11: Real-phone check
- Serves: R3, R11, R13, R18, R19, R25
- Depends on: M1-T9, M1-T10, and the production address from M1-T12 step 3 (T11 runs on the production build)
- Owner: QA, with Didit holding the phones
- Devices: Didit's iPhone 13 with Safari (decisions/2026-12-07-test-devices.md). The Android criteria below are reported as not run until an Android phone is available, never as passed.
- Acceptance criteria:
  - [ ] On Didit's iPhone (Safari) and Android phone (Chrome), every emoji in the emoji list looks the same in the export as in the preview. Phone models and OS versions are written in the QA run summary.
  - [ ] Sharing 20 images opens X's compose screen with all 20 images in order, on both phones.
  - [ ] Paste-to-share for the sample, from tapping the empty field with the sample on the clipboard to X's compose screen showing all images, has a median under 10 seconds over 5 runs on each phone.
  - [ ] Draft survives a quick tab close (iPhone 13, Safari, normal tab): type a new line ending in a unique word, then within 1 second close the tab from the tab switcher. Open the site in a new tab: the field shows the full text, including the unique word. Repeat 3 times; it passes only if all 3 keep the text.
  - [ ] Draft in a private tab (iPhone 13, Safari, private browsing): typing, the preview and the clear action work with no error shown. Reloading the same private tab shows the typed text if Safari kept it, or an empty field, with no error either way. After closing every private tab and opening the site in a new private tab, the field is empty. The draft typed in private never appears in a normal tab.
  - [ ] 20 pages at 9:16 (iPhone 13, Safari, normal tab): choose the 9:16 size and paste text long enough to split into exactly 20 pages (QA records the text used in the run summary). Scroll through the preview: all 20 pages show their text, none is blank or white, and Safari does not reload the page or show "A problem repeatedly occurred". Then share or download the 20 images: all 20 arrive, in order, and none is blank. Repeat once after switching sizes from 4:5 to 9:16 with the text already in place.
  - [ ] Typing with 20 pages at 9:16 (iPhone 13, Safari): with the 20-page text from the check above in place, put the cursor at the end of page 1 and type the line "Coba ketik cepat 1234567890" three times, pausing about 2 seconds between lines so the preview redraws. Every character appears in the field, in order, with none dropped or doubled, the field never stops responding, and after the last pause the preview shows the new text on the right page. QA screen-records the run at 60 fps and checks every key tap: no character takes more than 100 ms (6 frames) from the tap to appearing in the field (decisions/2026-12-07-typing-delay-limit.md). The run summary records the longest gap seen. One tap over 100 ms fails the check.
  - [ ] Alt text into X (iPhone 13, Safari, then the X app or x.com): paste the sample, tap the copy button next to page 1, and the page confirms the copy. Attach page 1's image to an X post, open its alt text field, and paste: the field holds exactly page 1's text, with line breaks and emoji intact and nothing extra. Repeat for the last page. With a page whose text is over 1,000 characters (QA records the text used), the page shows the too-long notice, and the pasted alt text fits in X's field, ending on a whole word.
- Plan:
  - Approach: Manual check by QA with Didit holding the phones. Didit hosts a build of `main` after M1-T9 and M1-T10 merge (Dev never deploys), for example on Cloudflare Pages, and shares the URL. QA writes a step-by-step script into the run summary: open the URL; check every emoji in the emoji list in the preview and in the exported image; share the 20-page text into X and check order; then time paste-to-share five times per phone, from tapping the empty field to X's compose screen showing all images, using the phone's screen recording to read the times off. Record phone models and OS versions.
  - Files: none in `src/`. QA's run summary in `.factory/runs/` and any lessons.
  - Test command: `npm run check` on the commit that's hosted, then the manual script.
  - Risks: If X takes fewer than 20 images, bring it to Didit; lowering `MAX_SHARE_IMAGES` is a one-line change. If iOS fails with 20 PNGs, it needs a JPEG decision. Blocked until Didit answers Q6 (which phones) and hosts the build.

## M1-T12: Launch
- Serves: launch day (PRD "Launch day"; decisions/2026-12-07-launch-after-m1.md)
- Depends on: M1-T9 and M1-T10 merged to main for the deploy; M1-T11 passing for the post
- Owner: Didit deploys and posts (Dev never deploys); QA checks the live site
- Didit's steps, in order:
  1. Wait for Boss to say M1-T9 and M1-T10 are merged and that Tech Lead's plan below names the host and its build settings.
  2. Sign in to that host with the GitHub account @lunchboxav and connect the repo `lunchboxav/coret`, with `main` as the production branch and the build settings from the plan.
  3. Deploy `main` and post the site's default address in the Coret group. No domain is needed.
  4. Hold the iPhone 13 for QA's M1-T11 check on that address.
  5. Once Boss says M1-T11 has passed, post the link on X from @kotakmakan, then post the link to your X post in the Coret group. The date of that post is launch day, and the PRD's 7-day count starts from it.
- Acceptance criteria:
  - [ ] The default address opens over https in Safari on the iPhone 13 and in a desktop browser, and shows the writing screen in Bahasa Indonesia. The run summary records the address and the commit that is live.
  - [ ] The live site sends the Content-Security-Policy from the tech spec, including `connect-src 'none'`, as a response header (checked with the browser's network tab or `curl -I`).
  - [ ] M1-T9's network check, repeated on the live address with the sample, finds no request that contains any of the sample's text and no request to another origin.
  - [ ] An unknown path on the address, such as `/tidak-ada`, shows either the writing screen or a not-found page, never a blank page or an error naming the host's build.
  - [ ] Every M1-T11 criterion passes on this address, with the Android criteria reported as not run. The commit live when Didit posts is the same one M1-T11 passed on. If anything is redeployed after T11 passes, QA reruns T11 before the post.
  - [ ] Didit's X post contains the live address, and its link and date are recorded in the QA run summary for this task.
- Plan:
  - Host: Cloudflare Pages, per `.factory/decisions/2026-12-07-hosting.md`. It reads `_headers` natively, so the CSP from M1-T9 needs no copy.
  - Build settings for Didit's step 2: framework preset "None" or "Vite", build command `npm run build`, build output folder `dist`, root folder left blank (the repo root), production branch `main`, and the environment variable `NODE_VERSION` = `22`. Nothing else is needed: no functions, no KV and no domain.
  - How `_headers` applies: M1-T9 adds `public/_headers` with a `/*` rule that carries the CSP from the tech spec (`default-src 'self'; connect-src 'none'; img-src 'self' blob: data:; style-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`) plus `Referrer-Policy: no-referrer` and `X-Content-Type-Options: nosniff`. Vite copies `public/` into `dist/`, so the file reaches `dist/_headers`, and Cloudflare Pages applies it to every response. The meta tag in `index.html` stays as a backup, but the header is what counts, and only the header can set `frame-ancestors`.
  - Unknown paths: keep `dist/` free of any `404.html`. Cloudflare Pages then serves `index.html`, so `/tidak-ada` shows the writing screen.
  - Code: none beyond M1-T9, whose plan now includes the full `_headers` file.
  - QA checks on the live address: `curl -sI https://<address>/` and `curl -sI https://<address>/tidak-ada` both return 200 with `content-security-policy` containing `connect-src 'none'`. Also check `curl -s https://<address>/tidak-ada | grep -c 'id="root"'`, then rerun `e2e/privacy.spec.ts` with `baseURL` set to the live address.
  - Risks: Cloudflare's dashboard may show "Workers" first. Pick the Pages option that connects to Git, not a Worker upload, or `_headers` won't apply. Pushing to `main` redeploys automatically, so any merge after T11 passes changes the live commit, and T11 then has to run again (already in the criteria). Didit can pause automatic deploys for the launch window if he wants. Preview builds of open PRs get public `*.pages.dev` addresses. That's fine, because the code is public anyway.

