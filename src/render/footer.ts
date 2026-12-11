import { MARK_FONT_SIZE } from './style';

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

  // Step down 1 px at a time until it fits. There is no minimum size: a long name of
  // wide emoji only gets smaller and is never cut (P2).
  for (let fontSize = MARK_FONT_SIZE; fontSize > 1; fontSize--) {
    const used =
      measure(right, fontSize) +
      (pageNumber === null ? 0 : measure(pageNumber, fontSize) + FOOTER_GAP);
    if (used <= available) return { fontSize, pageNumber, right };
  }
  return { fontSize: 1, pageNumber, right };
}
