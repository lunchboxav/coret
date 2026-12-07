# Brief critique: Coret (M0-T1)

Written by PM from `context/brief.md` (approved). Each item has an owner. Didit's answers go back into the brief.

## Gaps (the brief doesn't say, the PRD needs it)
- G1. More pages than one post allows. X takes 4 images per post; Instagram carousels have their own cap. What happens when a note needs more pages: warn, split into post groups, or cap the length? Owner: Didit.
- G2. Page numbering. Do images show "1/5"-style numbers? Owner: Didit.
- G3. Style options in the MVP. One fixed notes style, or choices (light/dark, font size, background)? Owner: Didit.
- G4. Tool mark content and placement. Text, domain or logo, and where on the image? Depends on the name (Q1). Owner: Didit.
- G5. Alt text delivery. The Web Share API can't attach alt text to an X post, so the user has to paste it. How do they get it: a copy button per page, all at once, something else? Owner: PM proposes, Didit confirms.
- G6. Share fallback. What happens where sharing files isn't supported (desktop, some browsers): download the images, a zip, or a message? Owner: Didit.
- G7. Input limits and empty states. Max text length, behaviour with empty or whitespace-only input, a single very long word or URL, line breaks and blank lines. Owner: PM proposes, Didit confirms.
- G8. Local drafts in the MVP. Is autosave a feature, and can the user clear it? Settings saved across visits? Owner: Didit.
- G9. Page-view counts. Are they in the MVP at all? (The choice of counter is Tech Lead's if yes.) Owner: Didit.
- G10. Offline / install to home screen. In or out of the MVP? Owner: Didit.

## Contradictions
- C1. "Nothing stored" (Problem) vs local drafts and settings (Constraints). Proposed reading: nothing stored on any server; storing on the device is fine. Owner: Didit.
- C2. "Every exported image carries a small tool mark" (Why now) vs "Should the tool mark be removable?" (Open questions). Owner: Didit (same as Q2).
- C3. 4:5 is fixed as the default in Constraints, but Open questions say verify X's display before locking it. Owner: Tech Lead checks, Didit decides.
- C4. The Problem says screenshots cut sentences mid-way, but the success criterion only checks for cut words. Should pages break only between words, or prefer sentence and paragraph ends? Owner: Didit.

## Success criteria nobody could check as written
- S1. "Paste-to-share under 10 seconds": no start and stop points, devices, note length or number of runs. Proposed: from tapping the input with text on the clipboard to the X compose screen showing the images, for the 600-word sample, median of 5 runs on named phones. Owner: PM proposes, Didit names the phones.
- S2. "First input within 1 second on a mid-range Android phone": which phone, cold or warm load, what network, and what counts as "first input". Lighthouse settings and page also unnamed. Owner: Tech Lead.
- S3. "Emoji render correctly": correct compared with what? Which emoji to test (skin tones, flags, ZWJ families, newest Unicode)? Should emoji look the same on every device, or use each phone's own emoji? Owner: Didit for same-vs-native, PM for the test list.
- S4. "Preview and exported images match exactly": pixel-identical, or same page breaks and line breaks? Owner: PM proposes (same breaks and same layout), Didit confirms.
- S5. "A 600-word Indonesian text": no fixed sample. Proposed: a fixture text committed to the repo with long words, URLs, hashtags, mentions, emoji and blank lines. Owner: PM.
- S6. "Within 4 weeks: posts with the tool mark from others, people ask 'pakai apa ini?'": no launch date, no count, no way to find posts without tracking. Proposed: manual X search for the mark text or domain, with a target number. Owner: Didit sets the number.
- S7. "Zero user text reaches any server" is checkable, but should name every flow: typing, preview, export, share, and any page-view request (no text in URLs or params). Owner: PM.

## Owners for the brief's open questions
1. Final product name and domain: Didit.
2. Is the tool mark removable: Didit.
3. How X shows 4:5 images in multi-image posts: Tech Lead checks (M0-T3), Didit decides the default.
4. X's alt-text limit and long pages: Tech Lead checks the limit, PM writes the behaviour for pages over it, Didit confirms.
5. DOM-to-image library vs canvas rendering: Tech Lead (spike in M0-T3).
