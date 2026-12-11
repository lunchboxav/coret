// The look of every page: a plain note, generic on purpose. No ruled lines, no
// coloured header and no icons, so it copies no notes app. The colours of each
// look live in looks.ts; the footer (mark, page number and name) is drawn there too.

export const FONT_FAMILY = 'CoretInter';
export const MARK_FONT_SIZE = 26;

export function textFont(fontSize: number): string {
  return `400 ${fontSize}px ${FONT_FAMILY}, system-ui, sans-serif`;
}
