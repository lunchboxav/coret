import type { Lang, Look } from '../anon/settings';
import { messages } from '../i18n';
import type { Page } from '../layout/layout';
import { FONT_SIZE, LINE_HEIGHT, PAGE_METRICS } from '../layout/metrics';
import { footerLayout, type FooterMeasure } from './footer';
import type { PageSize } from '../limits';
import { DEFAULT_LOOK, LOOKS } from './looks';
import { textFont } from './style';

/** The part of CanvasRenderingContext2D drawPage uses, so tests can pass a recorder. */
export type PageContext = Pick<
  CanvasRenderingContext2D,
  'fillStyle' | 'font' | 'textAlign' | 'textBaseline' | 'fillRect' | 'fillText' | 'measureText'
>;

/** How the note text is drawn: auto-fit picks these per note (M1-T13a). */
export interface Typography {
  fontSize: number;
  lineHeight: number;
}

export const DEFAULT_TYPOGRAPHY: Typography = { fontSize: FONT_SIZE, lineHeight: LINE_HEIGHT };

/** What goes in the footer besides the mark. */
export interface FooterInfo {
  /** Pages in the whole note. The page number shows only when there's more than one. */
  pageCount: number;
  name: string;
}

export const DEFAULT_FOOTER: FooterInfo = { pageCount: 1, name: '' };

/** Top of line `i`'s text, with the glyphs centred in the line height. */
export function lineTop(
  size: PageSize,
  i: number,
  typography: Typography = DEFAULT_TYPOGRAPHY,
): number {
  const m = PAGE_METRICS[size];
  return (
    m.paddingTop + i * typography.lineHeight + (typography.lineHeight - typography.fontSize) / 2
  );
}

/** Where the mark sits: right-aligned, vertically centred in the bottom band. */
export function markPosition(size: PageSize): { x: number; y: number } {
  const m = PAGE_METRICS[size];
  return { x: m.width - m.paddingX, y: m.height - m.markBand / 2 };
}

export function markText(lang: Lang): string {
  return messages[lang]['mark.text'];
}

/** Draws one page at full resolution. The mark is always drawn; there is no way to turn it off. */
export function drawPage(
  ctx: PageContext,
  page: Page,
  size: PageSize,
  lang: Lang,
  typography: Typography = DEFAULT_TYPOGRAPHY,
  footer: FooterInfo = DEFAULT_FOOTER,
  look: Look = DEFAULT_LOOK,
): void {
  const m = PAGE_METRICS[size];
  const colours = LOOKS[look];

  ctx.fillStyle = colours.background;
  ctx.fillRect(0, 0, m.width, m.height);

  ctx.fillStyle = colours.text;
  ctx.font = textFont(typography.fontSize);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  page.lines.forEach((line, i) => {
    if (line !== '') ctx.fillText(line, m.paddingX, lineTop(size, i, typography));
  });

  // Footer, inside the mark band so it never touches the note text.
  const measure: FooterMeasure = (text, fontSize) => {
    ctx.font = textFont(fontSize);
    return ctx.measureText(text).width;
  };
  const f = footerLayout(
    page.index,
    footer.pageCount,
    footer.name,
    markText(lang),
    m.width - 2 * m.paddingX,
    measure,
  );
  const y = m.height - m.markBand / 2;
  ctx.fillStyle = colours.muted;
  ctx.font = textFont(f.fontSize);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.fillText(f.right, m.width - m.paddingX, y);
  if (f.pageNumber !== null) {
    ctx.textAlign = 'left';
    ctx.fillText(f.pageNumber, m.paddingX, y);
  }
}
