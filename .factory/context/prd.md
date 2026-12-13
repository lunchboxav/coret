Status: approved

# PRD: Coret

Written by PM from the approved brief, Didit's answers (decisions/2026-12-07-*.md) and the brief critique (context/brief-critique.md). Didit accepted the PM proposals for Q1 to Q12 (decisions/2026-12-07-prd-open-questions.md). Didit changes the status line to approved.

## Problem and users
People on Indonesian X write long thoughts in their phone's notes app, screenshot them, and post the screenshots. Long notes need several screenshots cropped by hand, sentences get cut, the images carry status bars and odd sizes, and there's no alt text. Link-based tools (Telegraph, Rentry) lose reach and the "personal note" feel.

Coret lets someone paste text on their phone and get clean, correctly split, post-ready images with alt text in seconds, with no login and nothing sent to a server.

- Primary: Indonesian X users posting long thoughts and "utas", mostly on mobile.
- Secondary: Instagram users making text carousels, and anyone else doing the same.

## Requirements
Each is a behaviour a person can see or a test can assert.

**Writing**
- R1: Opening Coret shows a text field the user can type or paste into straight away. There's no login, sign-up or account prompt anywhere.
- R2: With empty or whitespace-only text, the share and download actions are disabled and a hint tells the user to write or paste something.
- R3: The text stays on the device between visits: closing and reopening Coret in the same browser restores it. A clear action empties the field and removes the saved text from the device.
- R4: The chosen image size and UI language are remembered on the device between visits.

**Splitting and preview**
- R5: Coret splits the text into pages that fit the chosen size and shows a preview of every page as the user types.
- R6: Pages break only between words; no word is ever split across two pages. Paragraph breaks and blank lines in the text are kept. When a page break is needed, Coret breaks at the last paragraph end that fits on the page; if none fits, at the last sentence end; if none fits, at the last word.
- R7: A single word, URL or hashtag too long for one line wraps onto the next line within the same page and is never split across pages.
- R8: The exported images match the preview: same page count, same line breaks, same page breaks, same positions of text and mark.

**Images**
- R9: The user can choose 4:5 (1080×1350, the default), 1:1 (1080×1080) or 9:16 (1080×1920). Every exported image is at least 1080 px wide.
- R10: Every image carries a small, non-removable mark in a bottom corner that never overlaps the note text. It reads "ditulis di Coret" when the UI is in Bahasa Indonesia and "written in Coret" when it's in English. It has no domain until Didit picks one.
- R11: Emoji in the text appear in the exported images the same as in the preview, on iOS Safari and Chrome Android, including skin tones, flags and joined emoji (such as families). Coret uses each phone's own emoji, so they may look different across devices but always match between preview and export.
- R12: The notes style is generic. Put side by side with Apple Notes, Google Keep and Samsung Notes, it doesn't copy any of their layout, colours or icons.

**Sharing and download**
- R13: When the device can share files and the note has 20 pages or fewer, a share action opens the device's share sheet with all the images in page order, so the user can pick X or Instagram.
- R14: A download action saves every image to the device, named in page order, for any number of pages.
- R15: When the note has more than 20 pages, the share action is replaced by download, with a short message saying there are too many images for one post.
- R16: When the device or browser can't share files, download is offered instead with a short explanation.
- R17: If making the images fails, the user sees an error message, the text is kept, and they can try again.

**Alt text**
- R18: Each page has alt text equal to that page's text. Next to each page's preview, a copy button copies that page's alt text in one tap.
- R19: When a page's text is longer than X's alt-text limit (Tech Lead confirms the limit in M0-T3), the user is told, and the copied alt text is cut at the last whole word before the limit.

**Privacy**
- R20: No network request contains any of the user's text, while typing, previewing, exporting, sharing or downloading. This includes any page-view counter: no text in its URL, parameters or body.
- R21: The only data Coret keeps is on the device (draft and settings). Nothing is sent to or stored on a server.

**Language and devices**
- R22: The UI is in Bahasa Indonesia by default, with a toggle to English. Every UI string exists in both languages.
- R23: Coret works on a 360 px wide phone screen with no sideways scrolling.

**Speed**
- R24: On a mid-range Android phone, the user can type within 1 second of the page starting to load, and Lighthouse mobile performance is 90 or more. (Tech Lead defines the phone, cache and network conditions in M0-T3.)
- R25: Paste-to-share takes under 10 seconds on a real Android phone and a real iPhone, measured as below.
- R26: No install-to-home-screen or offline mode in the MVP. (Amended 2026-12-09: page numbers and a style picker moved into the MVP by decisions/2026-12-09-design-pass-before-launch.md; see R27–R30.)

**Design (added 2026-12-09, decisions/2026-12-09-design-pass-before-launch.md)**
- R27: The note text is set as large as the page allows.
- R28: The user can pick one of two or three looks for the images, and the choice is remembered on the device.
- R29: Each image shows its page number (such as "1/3") and, if the user gave one, their name or handle in the footer, alongside the mark (R10).
- R30: The writing screen shows only the text field, on desktop in one centred column of readable width. The pages and the size, look, name, share and copy controls open from one "Preview & share" button. (Amended 2026-12-13 by decisions/2026-12-13-writing-first-redesign.md; was: on desktop the preview sits beside the text field, on phones directly under it.)

## Non-goals
- Accounts, login, backend, database.
- Shareable links to the note (v2 candidate).
- Rich text, images inside notes, custom font upload.
- Posting directly to X or Instagram through their APIs.
- Splitting a long note into several posts automatically, or capping the note length.
- Letting users remove the tool mark.
- A domain in the tool mark, until Didit picks one.
- Monetisation, and any tracking of content.
- Page-view counts, user-set font size, offline use and install to home screen (MVP; Didit, 2026-12-07). Page numbers and a few looks were moved into the MVP on 2026-12-09 (R27–R30).

## How success is measured
| Brief success criterion | Requirements | How it's checked |
|---|---|---|
| Paste-to-share into X under 10 s | R1, R5, R13, R25 | From tapping the empty text field with the 600-word sample on the clipboard, to the X compose screen showing all the images. Median of 5 runs on each test phone (see Q6). |
| 600-word Indonesian text splits with no cut words; preview matches export | R5–R8 | A fixed sample text kept in the repo (PM writes it in M1): about 600 words of Indonesian with long words, URLs, hashtags, mentions, emoji and blank lines. Check every page edge for split words and compare preview and export page by page. |
| Emoji render correctly on iOS Safari and Chrome Android | R11 | A fixed emoji list (single emoji, skin tones, flags, joined emoji, newest Unicode set) exported on both browsers and compared with the preview. |
| Zero user text reaches any server | R20, R21 | Browser network tab during typing, preview, export, share and download: no request contains any part of the text. |
| First input within 1 s; Lighthouse mobile ≥ 90 | R24 | Conditions set by Tech Lead in M0-T3. |
| Others post with the mark and ask "pakai apa ini?" | R10 | Target (Didit, 2026-12-07): posts with the mark from at least 10 X accounts other than Didit's within 7 days of launch day. Checked by a manual X search for "ditulis di Coret" and "written in Coret" on day 7, counting distinct accounts; replies asking what tool it is are noted but have no target. Launch day is defined below. |

## Launch day
Proposal: launch day is the day Didit first posts a public link to the production Coret site on X. The 7-day count runs from that post. Didit confirms this when approving the PRD.

## Resolved questions
Didit accepted these PM proposals on 2026-12-07 (decisions/2026-12-07-prd-open-questions.md):
- Q1: break at paragraph, then sentence, then word (R6).
- Q2: "ditulis di Coret" / "written in Coret", following the UI language, in a bottom corner (R10).
- Q3: download when file sharing isn't supported (R16).
- Q4: a copy button per page; cut at the last whole word over X's limit, with a notice (R18, R19).
- Q5: autosaved draft with a clear action (R3).
- Q7: each phone's own emoji, matching between preview and export (R11).
- Q8: 10 X accounts other than Didit's within 7 days of launch (success table); launch day proposed above.
- Q9 to Q12: no page numbers, one fixed style, no page-view counts, no offline or install (R26, Non-goals). Page numbers and one fixed style were reversed on 2026-12-09 (R27–R30).

## Open questions
- Q6 [Didit]: Which phones to time paste-to-share on. This had no PM proposal. Proposal now: Didit's own Android phone and iPhone, with model and OS version written in the QA run summary. Needed before M1 QA, not before PRD approval.
- Q13 [Tech Lead]: Confirm X's per-post image limit (Didit's working number is 20), its 4:5 display in multi-image posts, and its alt-text limit, in M0-T3.
