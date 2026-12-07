import { ALT_TEXT_MAX } from '../limits';

export interface FittedAlt {
  text: string;
  /** True when the text was shortened to fit. */
  cut: boolean;
}

const WHITESPACE = /\s/;

/**
 * Fits a page's text into X's alt text limit.
 * Length is the JavaScript string length (UTF-16 code units), which is never less than what X counts.
 */
export function fitAlt(text: string, max: number = ALT_TEXT_MAX): FittedAlt {
  if (text.length <= max) return { text, cut: false };

  // Last whitespace at or before max: everything before it is whole words.
  for (let i = max; i > 0; i--) {
    if (WHITESPACE.test(text[i] ?? '')) {
      const trimmed = text.slice(0, i).trimEnd();
      if (trimmed.length > 0) return { text: trimmed, cut: true };
    }
  }

  // No whitespace: cut at the last grapheme boundary at or before max.
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  let end = 0;
  for (const { index, segment } of segmenter.segment(text)) {
    if (index + segment.length > max) break;
    end = index + segment.length;
  }
  return { text: text.slice(0, end), cut: true };
}
