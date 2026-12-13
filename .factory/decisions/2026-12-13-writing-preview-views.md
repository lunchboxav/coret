# Decision: Writing and preview as two views in one page

- Date: 2026-12-13
- Status: approved
- Decided by: Tech Lead

## Context
M1-T15 (decisions/2026-12-13-writing-first-redesign.md) moves the pages, size, look, name, share and copy behind one "Pratinjau & bagikan" button with a back action. The note field must stay static HTML so typing works before the script loads (M1-T10), and share must run inside the user's tap using PNGs already made.

## Decision
- One page, two views (`write` and `preview`) held in `App` state; the hidden view gets the `hidden` attribute and is never unmounted. No router and no new dependency.
- `Preview` stays mounted while hidden, so layout and PNG export keep running, and the writing screen's page count reads its page total.
- Opening the preview pushes one history entry; back (button or the phone's back gesture) pops it. The current view is never saved; a reload always opens the writing view.

## Alternatives considered
- A router or a separate `/preview` URL: adds a dependency or a second HTML entry, and a reload on that URL would need the note before it exists.
- Unmounting the preview while writing: share would wait for export after opening, and the page count would need a second layout pass.
- A view switch without history: the phone's back gesture would leave the site from the preview.

## Consequences
- Export work while writing stays the same as before T15; if it hurts typing on phones we revisit this.
- Tests open the preview through one e2e helper, so later moves of the button touch one place.
