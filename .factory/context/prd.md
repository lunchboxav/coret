Status: draft

# PRD: Coret

Written by PM from the approved brief, Didit's answers (decisions/2026-12-07-*.md) and the brief critique (context/brief-critique.md). Didit changes the status line to approved. Items marked "Proposal" are PM's suggestion and stand until Didit says otherwise; they're also listed under Open questions.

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
- R3: The text stays on the device between visits: closing and reopening Coret in the same browser restores it. A clear action empties the field and removes the saved text from the device. (Proposal, see Q5.)
- R4: The chosen image size and UI language are remembered on the device between visits.

**Splitting and preview**
- R5: Coret splits the text into pages that fit the chosen size and shows a preview of every page as the user types.
- R6: Pages break only between words; no word is ever split across two pages. Paragraph breaks and blank lines in the text are kept. (Proposal: when a paragraph or sentence end fits on the page, break there first, see Q1.)
- R7: A single word, URL or hashtag too long for one line wraps onto the next line within the same page and is never split across pages.
- R8: The exported images match the preview: same page count, same line breaks, same page breaks, same positions of text and mark.

**Images**
- R9: The user can choose 4:5 (1080×1350, the default), 1:1 (1080×1080) or 9:16 (1080×1920). Every exported image is at least 1080 px wide.
- R10: Every image carries a small, non-removable mark reading "written in Coret" that never overlaps the note text. (Proposal: bottom corner; the mark's wording follows the UI language, "ditulis di Coret" in Bahasa Indonesia, see Q2.)
- R11: Emoji in the text appear in the exported images the same as in the preview, on iOS Safari and Chrome Android, including skin tones, flags and joined emoji (such as families).
- R12: The notes style is generic. Put side by side with Apple Notes, Google Keep and Samsung Notes, it doesn't copy any of their layout, colours or icons.

**Sharing and download**
- R13: When the device can share files and the note has 20 pages or fewer, a share action opens the device's share sheet with all the images in page order, so the user can pick X or Instagram.
- R14: A download action saves every image to the device, named in page order, for any number of pages.
- R15: When the note has more than 20 pages, the share action is replaced by download, with a short message saying there are too many images for one post.
- R16: When the device or browser can't share files, download is offered instead with a short explanation. (Proposal, see Q3.)
- R17: If making the images fails, the user sees an error message, the text is kept, and they can try again.

**Alt text**
- R18: Each page has alt text equal to that page's text. The user can copy each page's alt text with one tap. (Proposal, see Q4.)
- R19: When a page's text is longer than X's alt-text limit (Tech Lead confirms the limit in M0-T3), the user is told, and the copied alt text is cut at the last whole word before the limit. (Proposal, see Q4.)

**Privacy**
- R20: No network request contains any of the user's text, while typing, previewing, exporting, sharing or downloading. This includes any page-view counter: no text in its URL, parameters or body.
- R21: The only data Coret keeps is on the device (draft and settings). Nothing is sent to or stored on a server.

**Language and devices**
- R22: The UI is in Bahasa Indonesia by default, with a toggle to English. Every UI string exists in both languages.
- R23: Coret works on a 360 px wide phone screen with no sideways scrolling.

**Speed**
- R24: On a mid-range Android phone, the user can type within 1 second of the page starting to load, and Lighthouse mobile performance is 90 or more. (Tech Lead defines the phone, cache and network conditions in M0-T3.)
- R25: Paste-to-share takes under 10 seconds on a real Android phone and a real iPhone, measured as below.

## Non-goals
- Accounts, login, backend, database.
- Shareable links to the note (v2 candidate).
- Rich text, images inside notes, custom font upload.
- Posting directly to X or Instagram through their APIs.
- Splitting a long note into several posts automatically, or capping the note length.
- Letting users remove the tool mark.
- A domain in the tool mark, until Didit picks one.
- Monetisation, and any tracking of content.

## How success is measured
| Brief success criterion | Requirements | How it's checked |
|---|---|---|
| Paste-to-share into X under 10 s | R1, R5, R13, R25 | From tapping the empty text field with the 600-word sample on the clipboard, to the X compose screen showing all the images. Median of 5 runs on each named phone (see Q6). |
| 600-word Indonesian text splits with no cut words; preview matches export | R5–R8 | A fixed sample text kept in the repo (PM writes it in M1): about 600 words of Indonesian with long words, URLs, hashtags, mentions, emoji and blank lines. Check every page edge for split words and compare preview and export page by page. |
| Emoji render correctly on iOS Safari and Chrome Android | R11 | A fixed emoji list (single emoji, skin tones, flags, joined emoji, newest Unicode set) exported on both browsers and compared with the preview. |
| Zero user text reaches any server | R20, R21 | Browser network tab during typing, preview, export, share and download: no request contains any part of the text. |
| First input within 1 s; Lighthouse mobile ≥ 90 | R24 | Conditions set by Tech Lead in M0-T3. |
| Within 4 weeks of launch, others post with the mark and ask "pakai apa ini?" | R10 | Manual X search for "written in Coret" / "ditulis di Coret" and replies asking what tool it is, 4 weeks after launch day. Target number from Didit (see Q8). |

## Open questions
Owner in brackets. Proposals above stand until answered.
- Q1 [Didit]: Should pages prefer to break at paragraph and sentence ends, or only guarantee no cut words? Proposal: prefer paragraph, then sentence, then word.
- Q2 [Didit]: The mark's exact wording, language and placement. Proposal: "ditulis di Coret" / "written in Coret", following the UI language, in a bottom corner.
- Q3 [Didit]: When file sharing isn't supported, is download enough? Proposal: yes.
- Q4 [Didit]: How users get alt text, and what happens over X's limit. Proposal: a copy button per page; cut at the last whole word with a notice.
- Q5 [Didit]: Is the autosaved draft in the MVP? Proposal: yes, with a clear action.
- Q6 [Didit]: Which phones to time paste-to-share on (one Android, one iPhone).
- Q7 [Didit]: Should emoji look the same on every device (one bundled emoji set) or use each phone's own emoji? Proposal: each phone's own emoji, matching between preview and export.
- Q8 [Didit]: Launch-day definition and the target number of other people's posts in the first 4 weeks.
- Q9 [Didit]: Page numbers such as "1/5" on each image? Proposal: no in the MVP.
- Q10 [Didit]: Style options (light/dark, font size, background) in the MVP? Proposal: one fixed style.
- Q11 [Didit]: Page-view counts in the MVP? Proposal: no. (If yes, Tech Lead picks the counter.)
- Q12 [Didit]: Offline use or install to home screen in the MVP? Proposal: no.
- Q13 [Tech Lead]: Confirm X's per-post image limit (Didit's working number is 20), its 4:5 display in multi-image posts, and its alt-text limit, in M0-T3.
