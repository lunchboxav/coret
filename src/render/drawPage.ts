import type { Lang } from '../anon/settings';
import { messages } from '../i18n';
import type { Page } from '../layout/layout';
import { PAGE_METRICS } from '../layout/metrics';
import type { PageSize } from '../limits';
import { BACKGROUND, MARK_COLOR, MARK_FONT_SIZE, TEXT_COLOR, textFont } from './style';

/** The part of CanvasRenderingContext2D drawPage uses, so tests can pass a recorder. */
export type PageContext = Pick<
  CanvasRenderingContext2D,
  'fillStyle' | 'font' | 'textAlign' | 'textBaseline' | 'fillRect' | 'fillText'
>;

/** Top of line `i`'s text, with the glyphs centred in the line height. */
export function lineTop(size: PageSize, i: number): number {
  const m = PAGE_METRICS[size];
  return m.paddingTop + i * m.lineHeight + (m.lineHeight - m.fontSize) / 2;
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
export function drawPage(ctx: PageContext, page: Page, size: PageSize, lang: Lang): void {
  const m = PAGE_METRICS[size];

  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, m.width, m.height);

  ctx.fillStyle = TEXT_COLOR;
  ctx.font = textFont(m.fontSize);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  page.lines.forEach((line, i) => {
    if (line !== '') ctx.fillText(line, m.paddingX, lineTop(size, i));
  });

  const mark = markPosition(size);
  ctx.fillStyle = MARK_COLOR;
  ctx.font = textFont(MARK_FONT_SIZE);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(markText(lang), mark.x, mark.y);
}
