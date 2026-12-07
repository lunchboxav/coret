// Splits text into the pieces the layout engine wraps. Pure: no DOM, no canvas.

export interface Token {
  /** The visible part: a run of non-space characters. Empty only for leading indentation. */
  word: string;
  /** Spaces or tabs after the word, up to the next word or the paragraph end. */
  trailing: string;
  /** Offset of the token's first character in the full text. */
  start: number;
  /** Offset just after the token's trailing space. */
  end: number;
  /** The word ends a sentence: `.`, `!`, `?` or `…`, optionally followed by a closing quote or bracket. */
  sentenceEnd: boolean;
}

const wordSegmenter = new Intl.Segmenter(undefined, { granularity: 'word' });
const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

const SPACE = /^\s+$/;
const SENTENCE_END = /[.!?…]["'”’»)\]]*$/;

/** Tokens of one paragraph (text without `\n`), with offsets relative to `offset`. */
export function tokenize(paragraph: string, offset = 0): Token[] {
  const tokens: Token[] = [];
  let current: Token | null = null;
  for (const { segment, index } of wordSegmenter.segment(paragraph)) {
    const isSpace = SPACE.test(segment);
    if (isSpace) {
      if (!current) {
        current = { word: '', trailing: '', start: offset + index, end: 0, sentenceEnd: false };
      }
      current.trailing += segment;
    } else {
      if (current && current.trailing !== '') {
        tokens.push(current);
        current = null;
      }
      if (!current) {
        current = { word: '', trailing: '', start: offset + index, end: 0, sentenceEnd: false };
      }
      current.word += segment;
    }
  }
  if (current) tokens.push(current);
  for (const token of tokens) {
    token.end = token.start + token.word.length + token.trailing.length;
    token.sentenceEnd = SENTENCE_END.test(token.word);
  }
  return tokens;
}

/** User-perceived characters, so joined emoji and flags stay whole. */
export function graphemes(text: string): string[] {
  return Array.from(graphemeSegmenter.segment(text), (s) => s.segment);
}
