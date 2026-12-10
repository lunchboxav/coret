import { MARK_FONT_SIZE } from './style';

/** Smallest footer size when a long name and a page number don't fit on one line. */
export const FOOTER_MIN_FONT_SIZE = 20;
/** Least space between the page number and the right side. */
export const FOOTER_GAP = 40;
const SEPARATOR = ' · ';

/** Width of `text` drawn at `fontSize`, in page pixels. */
export type FooterMeasure = (text: string, fontSize: number) => number;

export interface Footer {
  fontSize: number;
  /** "2/3", or null on a one-page note. */
  pageNumber: string | null;
  /** The name and the mark, or only the mark when there's no name. */
  right: string;
}

/**
 * Lays out the footer (pure: the measurer is passed in). The name is trimmed and
 * shown as typed; an empty name leaves nothing behind, not even the separator.
 */
export function footerLayout(
  index: number,
  pageCount: number,
  name: string,
  mark: string,
  available: number,
  measure: FooterMeasure,
): Footer {
  const trimmed = name.trim();
  const right = trimmed === '' ? mark : `${trimmed}${SEPARATOR}${mark}`;
  const pageNumber = pageCount > 1 ? `${index + 1}/${pageCount}` : null;

  for (let fontSize = MARK_FONT_SIZE; fontSize > FOOTER_MIN_FONT_SIZE; fontSize--) {
    const used =
      measure(right, fontSize) +
      (pageNumber === null ? 0 : measure(pageNumber, fontSize) + FOOTER_GAP);
    if (used <= available) return { fontSize, pageNumber, right };
  }
  return { fontSize: FOOTER_MIN_FONT_SIZE, pageNumber, right };
}
