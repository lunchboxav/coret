import type { PageSize } from '../limits';
import { PAGE_METRICS, type LayoutMetrics } from './metrics';
import { graphemes, tokenize } from './tokens';

/** Width of a string in the same units as the metrics. Injected so tests need no canvas. */
export type Measure = (text: string) => number;

export interface Line {
  text: string;
  /** The line ends a paragraph (or is a blank line). */
  paraEnd: boolean;
  /** The line ends right after a sentence end. */
  sentenceEnd: boolean;
}

export interface Page {
  index: number;
  lines: string[];
  /** The page's original text, trimmed. The source for alt text (M1-T8). */
  text: string;
  /** Offsets of the page's text in the full text: `text.slice(start, end)`. */
  start: number;
  end: number;
}

interface RawLine extends Line {
  start: number;
  /** Where the next line starts. */
  end: number;
  /** Offsets just after each sentence end on this line, where a page may break. */
  sentenceBreaks: number[];
  /** The line is a piece of an unbreakable run that goes on to the next line. */
  runContinues: boolean;
}

function lineOf(text: string, start: number, end: number, flags: Partial<RawLine> = {}): RawLine {
  return {
    text: text.slice(start, end).replace(/\s+$/, ''),
    start,
    end,
    paraEnd: false,
    sentenceEnd: false,
    sentenceBreaks: [],
    runContinues: false,
    ...flags,
  };
}

/** Wraps text from `from` into at most `limit` lines. */
function wrap(
  text: string,
  from: number,
  limit: number,
  width: number,
  measure: Measure,
): RawLine[] {
  const lines: RawLine[] = [];
  let pos = from;

  while (pos < text.length && lines.length < limit) {
    const newline = text.indexOf('\n', pos);
    const paraStop = newline === -1 ? text.length : newline;
    const next = newline === -1 ? text.length : newline + 1;
    const paragraph = text.slice(pos, paraStop);

    if (paragraph.trim() === '') {
      lines.push(lineOf(text, pos, next, { paraEnd: true }));
      pos = next;
      continue;
    }

    const tokens = tokenize(paragraph, pos);
    let lineStart = tokens[0].start;
    let lineText = '';
    let breaks: number[] = [];

    const closeLine = (end: number, flags: Partial<RawLine> = {}) => {
      lines.push(lineOf(text, lineStart, end, { sentenceBreaks: breaks, ...flags }));
      breaks = [];
      lineText = '';
      lineStart = end;
    };

    for (let i = 0; i < tokens.length && lines.length < limit; i++) {
      const token = tokens[i];
      const candidate = lineText + token.word;

      if (lineText !== '' && measure(candidate) > width) {
        closeLine(token.start);
        if (lines.length >= limit) break;
      }

      if (lineText === '' && measure(token.word) > width) {
        // An unbreakable run wider than a line (a long URL or word): cut it into
        // whole graphemes, line by line, and never break a page inside it.
        let pieceStart = token.start;
        let piece = '';
        for (const g of graphemes(token.word)) {
          if (piece !== '' && measure(piece + g) > width) {
            closeLine(pieceStart + piece.length, { runContinues: true });
            pieceStart += piece.length;
            piece = '';
            if (lines.length >= limit) break;
          }
          piece += g;
        }
        if (lines.length >= limit) break;
        lineStart = pieceStart;
        lineText = piece + token.trailing;
      } else {
        if (lineText === '') lineStart = token.start;
        lineText += token.word + token.trailing;
      }

      if (token.sentenceEnd) breaks.push(token.end);
    }

    if (lines.length >= limit) break;
    const last = tokens[tokens.length - 1];
    closeLine(next, { paraEnd: true, sentenceEnd: last.sentenceEnd });
    pos = next;
  }

  for (const line of lines) {
    if (!line.sentenceEnd && line.sentenceBreaks.includes(line.end)) line.sentenceEnd = true;
  }
  return lines;
}

function lastIndex<T>(items: T[], test: (item: T) => boolean): number {
  for (let i = items.length - 1; i >= 0; i--) if (test(items[i])) return i;
  return -1;
}

function skipSpace(text: string, pos: number): number {
  while (pos < text.length && /\s/.test(text[pos])) pos++;
  return pos;
}

/**
 * Splits text into pages (R5, R6, R7). When the text doesn't fit, a page breaks at
 * its last paragraph end; otherwise at its last sentence end; otherwise after its
 * last whole line. Words, URLs, hashtags and emoji are never split across pages.
 */
export function layout(
  text: string,
  size: PageSize,
  measure: Measure,
  metrics: LayoutMetrics = PAGE_METRICS[size],
): Page[] {
  const source = text.replace(/\r\n?/g, '\n');
  const { lineWidth, linesPerPage } = metrics;
  const pages: Page[] = [];
  let pos = skipSpace(source, 0);

  while (pos < source.length) {
    const lines = wrap(source, pos, linesPerPage + 1, lineWidth, measure);
    let pageLines: RawLine[];
    let breakAt: number;

    if (lines.length <= linesPerPage) {
      pageLines = lines;
      breakAt = source.length;
    } else {
      const fits = lines.slice(0, linesPerPage);
      const para = lastIndex(fits, (line) => line.paraEnd);
      const sentence = lastIndex(fits, (line) => line.sentenceBreaks.length > 0);

      if (para >= 0) {
        pageLines = fits.slice(0, para + 1);
        breakAt = fits[para].end;
      } else if (sentence >= 0) {
        const line = fits[sentence];
        breakAt = line.sentenceBreaks[line.sentenceBreaks.length - 1];
        pageLines = [...fits.slice(0, sentence), lineOf(source, line.start, breakAt)];
      } else {
        let last = lastIndex(fits, (line) => !line.runContinues);
        // A run longer than a whole page can't happen at our sizes; if it does,
        // break it at the page end rather than loop forever.
        if (last < 0) last = fits.length - 1;
        pageLines = fits.slice(0, last + 1);
        breakAt = fits[last].end;
      }
    }

    while (pageLines.length > 0 && pageLines[pageLines.length - 1].text === '') pageLines.pop();
    if (pageLines.length > 0) {
      pages.push({
        index: pages.length,
        lines: pageLines.map((line) => line.text),
        text: source.slice(pos, breakAt).trim(),
        start: pos,
        end: breakAt,
      });
    }
    pos = skipSpace(source, breakAt);
  }

  return pages;
}
