# Decision: Design pass before launch

- Date: 2026-12-09
- Status: approved
- Decided by: Didit

## Context
Didit isn't happy with how Coret looks on coret-app.netlify.app. The exported images, which are what people see on X, have small text at the top of a mostly empty card, a single look, and only a tiny "ditulis di Coret" mark. Boss compared similar apps: Post Utils' quote card maker (auto-fit type), Text Card Maker at textcard.net (local-only and multi-page, with 78 styles), and Typeframe.

## Decision
Add one design task to M1, before T11 and launch, covering:
- Auto-fit type: text is set as large as the page allows.
- Two or three opinionated looks for the images (for example warm paper, dark, and one bold color).
- Page numbers on each image (such as "1/3") and the user's name or handle in the footer.
- Preview layout: beside the text on desktop, directly under it on phones.

## Alternatives considered
- Launch as-is and improve later: rejected, because every shared image doubles as Coret's advert.

## Consequences
- PM writes the task with criteria, Tech Lead plans it, and Dev builds it after T9.
- T11 runs on the new design.
