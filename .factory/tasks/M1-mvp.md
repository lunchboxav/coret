# M1: MVP

Goal: someone pastes a note on their phone and shares correctly split, marked images with alt text, with nothing leaving the device.

Written by PM from the approved PRD and tech spec. Every PRD requirement (R1–R26) maps to at least one task below. Fixed test inputs: `.factory/fixtures/sample-600-id.txt` ("the sample") and `.factory/fixtures/emoji-list.txt` ("the emoji list"). "Phone viewport" means 360 px wide unless stated.

Blocked: tasks that draw pages (T5 onward) depend on Didit confirming the canvas rendering choice on his phones (tech spec open question 1, `decisions/2026-12-07-rendering.md`). T1–T4 can start now.

## Coverage
| Requirement | Tasks |
|---|---|
| R1 | T1 |
| R2 | T7 |
| R3 | T3 |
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
| R18, R19 | T8 |
| R20, R21 | T9 |
| R22 | T1, T2 |
| R23 | T1 |
| R24 | T10 |
| R25 | T11 |

## M1-T1: Writing screen
- Serves: R1, R22, R23
- Depends on: none
- Acceptance criteria:
  - [ ] Opening the site shows a text field the user can type and paste into, with no login, sign-up or account prompt anywhere on the page.
  - [ ] All visible UI text is in Bahasa Indonesia on a first visit.
  - [ ] Pasting the sample shows all of it in the field, with blank lines kept.
  - [ ] At a 360 px wide viewport, the page has no sideways scroll, with the field empty and with the sample pasted.
  - [ ] The project's test command runs and passes.
- Plan: (Tech Lead fills this in)

## M1-T2: Language toggle
- Serves: R4, R22
- Depends on: M1-T1
- Acceptance criteria:
  - [ ] A visible toggle switches every UI string between Bahasa Indonesia and English without reloading or losing typed text.
  - [ ] An automated test fails if any UI string exists in one language and not the other.
  - [ ] After choosing English and reloading, the UI is in English.
  - [ ] If the saved language setting is missing, unreadable or an unknown value, the UI opens in Bahasa Indonesia with no error shown.
- Plan: (Tech Lead fills this in)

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
- Plan: (Tech Lead fills this in)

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
- Plan: (Tech Lead fills this in)

## M1-T5: Page preview, sizes and mark
- Serves: R4, R5, R9, R10, R12, R26
- Depends on: M1-T4, Didit's rendering confirmation
- Acceptance criteria:
  - [ ] Every page of the sample appears in the preview, in order, and the preview updates after the user stops typing.
  - [ ] The user can pick 4:5, 1:1 or 9:16; 4:5 is selected on a first visit; changing size changes page shape and re-splits the text.
  - [ ] The chosen size is still selected after a reload.
  - [ ] Every page shows the mark in a bottom corner: "ditulis di Coret" in Bahasa Indonesia, "written in Coret" in English. It has no domain and can't be turned off.
  - [ ] On a page filled to the last line, the mark doesn't overlap any text.
  - [ ] Pages show only note text and the mark: no page numbers, and there's no style picker.
  - [ ] Put side by side with Apple Notes, Google Keep and Samsung Notes, the page style doesn't copy their layout, colours or icons. Didit confirms with a screenshot.
- Plan: (Tech Lead fills this in)

## M1-T6: Exporting images
- Serves: R8, R9, R11, R17
- Depends on: M1-T5
- Acceptance criteria:
  - [ ] Exported images are exactly 1080×1350 (4:5), 1080×1080 (1:1) and 1080×1920 (9:16).
  - [ ] For the sample in all three sizes, each exported image matches its preview page: same page count, line breaks, page breaks, and positions of text and mark.
  - [ ] Every emoji in the emoji list looks the same in the export as in the preview, in WebKit and Chromium.
  - [ ] When making an image fails (simulated), the user sees an error message in the current UI language, the text is kept, and trying again works.
- Plan: (Tech Lead fills this in)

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
- Plan: (Tech Lead fills this in)

## M1-T8: Alt text
- Serves: R18, R19
- Depends on: M1-T4
- Acceptance criteria:
  - [ ] Each page's preview has a copy button; tapping it puts exactly that page's text on the clipboard.
  - [ ] A page of 1,000 characters or fewer copies in full, with no notice.
  - [ ] A page over 1,000 characters shows a notice, and the copied text is 1,000 characters or fewer and ends at a whole word.
  - [ ] If copying fails (clipboard blocked), the user sees an error message and nothing else changes.
- Plan: (Tech Lead fills this in)

## M1-T9: Privacy check
- Serves: R20, R21
- Depends on: M1-T7, M1-T8
- Acceptance criteria:
  - [ ] An automated test types the sample, previews, exports, downloads and copies alt text, and no network request contains any part of the sample (checked with every 10-character run of the text).
  - [ ] The site makes no request to any origin other than its own.
  - [ ] After that flow, the browser's storage for the site holds only the draft and the settings.
- Plan: (Tech Lead fills this in)

## M1-T10: Speed
- Serves: R24
- Depends on: M1-T7
- Acceptance criteria:
  - [ ] Lighthouse mobile performance is 90 or more on the production build, under the conditions in the tech spec.
  - [ ] With the app's script slowed per the tech spec, the user can type in the field before the script finishes loading, and that text is kept once it loads.
- Plan: (Tech Lead fills this in)

## M1-T11: Real-phone check
- Serves: R11, R13, R25
- Depends on: M1-T9, M1-T10, a hosted build Didit's phones can open, Q6 (test phones)
- Owner: QA, with Didit holding the phones
- Acceptance criteria:
  - [ ] On Didit's iPhone (Safari) and Android phone (Chrome), every emoji in the emoji list looks the same in the export as in the preview. Phone models and OS versions are written in the QA run summary.
  - [ ] Sharing 20 images opens X's compose screen with all 20 images in order, on both phones.
  - [ ] Paste-to-share for the sample, from tapping the empty field with the sample on the clipboard to X's compose screen showing all images, has a median under 10 seconds over 5 runs on each phone.
- Plan: (Tech Lead fills this in)
