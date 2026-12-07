# Conventions: Coret

Started from the brief. Tech Lead fills in the commands and keeps this file up to date during Milestone 0.

## Commands
- Install: `<set by Tech Lead in M0-T3>`
- Run locally: `<set by Tech Lead in M0-T3>`
- Test: `<set by Tech Lead in M0-T3>`
- Lint: `<set by Tech Lead in M0-T3>`
- Build: `<set by Tech Lead in M0-T3>`

## Stack
- Vite + React + TypeScript, built as a static site.
- Everything runs in the browser. No backend, no database.

## Folder rules
- `src/anon/`: anonymous-first plumbing (local drafts, settings). It must not import from the rest of the app, so it can be extracted into a shared kit later.
- Fonts are self-hosted under the app's assets. No font CDNs.

## Product rules
- UI copy in Bahasa Indonesia by default, with an English toggle. No hard-coded UI strings outside the translation files.
- Mobile-first: design and test on a phone-sized screen first.
- The notes style is generic and never copies Apple Notes or another brand's UI.

## Never
- Send user text to any server, analytics tool or third-party script.
- Add tracking beyond privacy-friendly page-view counts.
- Commit secrets or tokens.
