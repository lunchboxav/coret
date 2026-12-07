Status: approved

# Brief: Coret (notes-to-image, working name)

## Problem
People write long thoughts in their phone's notes app, screenshot them, and post the screenshots on X and Instagram. It works, but it's clumsy:
- Long notes need several screenshots, cropped by hand, often cutting sentences mid-way.
- Screenshots carry status bars, UI clutter and inconsistent sizes.
- Images have no alt text, so the words are invisible to screen readers and search.

Anonymous publishing tools (Telegraph, Rentry, JustPaste.it) produce links, not images. On social media, links get less reach and lose the casual "personal note" feel, so people keep screenshotting.

The opportunity: paste text, get clean, correctly split, post-ready images with alt text, in seconds, with no login and nothing stored.

## Who it's for
- Primary: Indonesian X users who post long thoughts, "utas" and notes screenshots, mostly on mobile.
- Secondary: Instagram users making text carousels, and anyone elsewhere doing the same.

## Why now
- Posting notes screenshots is already a common habit on Indonesian X; the behaviour exists, only the tool is missing.
- Modern browsers can render and share images entirely on the device (Web Share API with files), so no backend is needed.
- It is the first reference app for the anonymous-first manifesto: create before you identify, store as little as possible, beat the workaround on speed.
- The goal is reputation, not revenue: every exported image carries a small tool mark, so each post is distribution.

## What success looks like
(observable and checkable)
- Paste-to-share into the X app takes under 10 seconds on a real Android phone and an iPhone.
- A 600-word Indonesian text splits into pages with no cut words; preview and exported images match exactly.
- Emoji render correctly in exports on iOS Safari and Chrome Android.
- Zero user text reaches any server (verifiable in the browser's network tab).
- First input is possible within 1 second on a mid-range Android phone; Lighthouse mobile performance ≥ 90.
- Within 4 weeks of launch: posts with the tool mark appear from people other than the creator, and people ask "pakai apa ini?" under them.

## Constraints
- Time: side project; MVP shippable in a few weekends, built milestone by milestone with exit criteria.
- Budget: near zero. Static hosting only (Cloudflare Pages or Vercel), no paid services.
- Tech: Vite + React + TypeScript, static site, everything client-side. Export at 1080px width minimum with sizes 4:5 (1080×1350, default), 1:1 and 9:16. Self-hosted open-licence fonts. Keep anonymous-first plumbing (local drafts, settings) in its own module, e.g. `src/anon/`, for later extraction into a shared kit.
- Product: no login, no backend, no database. UI in Bahasa Indonesia by default with an English toggle. Mobile-first.
- Legal/brand: the "notes" style must be generic and must not copy Apple Notes or any brand's UI. No tracking of content; privacy-friendly page-view counts at most.

## Out of scope
- Accounts, login, backend, database.
- Shareable links to the note (candidate for v2).
- Rich text, images inside notes, custom font upload.
- Posting directly to X or Instagram via their APIs.
- Monetisation.

## Open questions
- Final product name and domain. Answered 2026-12-07: the name is Coret; domain later (decisions/2026-12-07-product-name.md).
- Should the tool mark be removable? Answered 2026-12-07: no, every image carries a small "written in Coret" mark for now (decisions/2026-12-07-tool-mark.md).
- How does X crop or display 4:5 images in multi-image posts? Verify before locking the default size.
- What is X's current alt-text length limit, and how should long pages be handled?
- DOM-to-image library vs direct canvas rendering: which gives crisp text and correct emoji on mobile?

## Answers since approval (M0-T1, 2026-12-07)
Recorded by PM from Didit's answers. Full critique: context/brief-critique.md.
- "Nothing stored" means nothing on any server. Drafts and settings may stay on the device (decisions/2026-12-07-storage-scope.md).
- Up to 20 images (X's per-post limit as Didit understands it), Coret shares as usual. Above 20, the user downloads the images and decides what to do (decisions/2026-12-07-page-overflow.md). Tech Lead confirms the limit in M0-T3.
- Every image carries a small, non-removable "written in Coret" mark (decisions/2026-12-07-tool-mark.md).
- The product name is Coret; domain later (decisions/2026-12-07-product-name.md).
- Critique items Didit hasn't answered yet are carried into context/prd.md as open questions, each with a PM proposal.
