# Decision: Render pages with direct Canvas 2D and Coret's own layout engine

- Date: 2026-12-07
- Status: approved
- Decided by: Tech Lead, approved by Didit on 2026-12-07

## Context
R8 says the preview and the exported images must match exactly: same pages, same line breaks, same mark position. R11 needs colour emoji in exports on iOS Safari and Chrome Android. The brief left open whether to capture the DOM (html-to-image, modern-screenshot) or draw directly on a canvas. Spike: `spikes/2026-12-07-rendering/`.

## Spike results (2026-12-07, Playwright on the Linux box: Chromium with Pixel 7 emulation, WebKit with iPhone 14 emulation)
| | A: Canvas 2D | B1: html-to-image | B2: modern-screenshot |
|---|---|---|---|
| 1080×1350 output | yes, both engines | yes, both | yes, both |
| Colour emoji (skin tone, flag, family, ZWJ) | yes, both | yes, both | yes, both |
| Self-hosted Inter used | yes | yes | yes |
| Same bytes on repeat export | yes | yes | yes |
| Time for page 1 | 4 pages in 73 ms (Chromium), 385 ms (WebKit) | 48 / 90 ms per page | 48 / 83 ms per page |
| Who decides line breaks | our code | the browser's CSS | the browser's CSS |

The deciding observation: the same long URL broke at `yang-` / `sangat` in Chromium and at `yang-s` / `angat` in WebKit. Line breaking differs between engines, so with DOM capture the page split has to be measured from the DOM on each device and then captured as a second step, and preview-equals-export depends on two systems agreeing. With direct canvas, one layout function produces the lines and pages, and the preview and the export are drawn from that same result, so R8 holds by construction.

## Decision
- Lay out text with our own engine (`src/layout/`) using `CanvasRenderingContext2D.measureText`, `Intl.Segmenter` for graphemes, and the R6 break order (paragraph, then sentence, then word; long words, URLs and hashtags wrap by grapheme inside the page, preferring `/`, `-` and `?` break points).
- Draw every page with Canvas 2D (`src/render/`). The preview shows the same canvases scaled down with CSS. No DOM-to-image library.
- Wait for `document.fonts.load()` on the Coret font before any layout or drawing.
- Use each phone's own colour emoji through the canvas font stack (R11).

## Alternatives considered
- html-to-image: works in emulation, but page splitting would depend on the browser's CSS line breaking, measured separately from capture, and SVG foreignObject capture has a history of missing fonts and images on the first capture in iOS Safari.
- modern-screenshot: same trade-offs as html-to-image, and one more dependency.

## Not proven yet
Emulation runs WebKit and Chromium on Linux with Noto Color Emoji. It is not iOS Safari with Apple Color Emoji, or Chrome on a real Android phone. **Before this moves to approved**, Didit opens the spike page on his iPhone (Safari) and Android phone (Chrome), taps "Run spike", and sends a screenshot. Approval needs: CoretInter loaded is true, A's colour emoji count is above 0, and the page thumbnails show colour emoji with no missing glyphs.

## Consequences
- We own line breaking, so `src/layout/` needs thorough unit tests, especially for R6 and R7 edge cases.
- No rich text later without extending the layout engine. That fits the non-goals.
- Exports can't use CSS styling. The one fixed style (R26) is drawn in code.

## Approval note (2026-12-07)
Didit confirmed the canvas approach in the Coret group without waiting for the real-phone spike run. The real-device emoji and font checks are still covered by QA's extra_checklist in Milestone 1.
