// The look of every page: a plain note, generic on purpose. No ruled lines, no
// coloured header, no icons and no page numbers, so it copies no notes app.

export const FONT_FAMILY = 'CoretInter';
export const BACKGROUND = '#fbfaf7';
export const TEXT_COLOR = '#2b2b2b';
export const MARK_COLOR = '#8f8b82';
export const MARK_FONT_SIZE = 26;

export function textFont(fontSize: number): string {
  return `400 ${fontSize}px ${FONT_FAMILY}, system-ui, sans-serif`;
}
