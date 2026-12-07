import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { layout, type Measure } from './layout';
import { PAGE_METRICS } from './metrics';
import { graphemes } from './tokens';

const fixture = (name: string) =>
  readFileSync(fileURLToPath(new URL(`../../.factory/fixtures/${name}`, import.meta.url)), 'utf8');

// Rough real-size widths: Latin glyphs about half the font size, emoji a bit wider than it.
const { fontSize } = PAGE_METRICS['4:5'];
const measure: Measure = (s) =>
  graphemes(s).reduce(
    (w, g) => w + (/\p{Extended_Pictographic}/u.test(g) ? 1.2 : 0.55) * fontSize,
    0,
  );

const isSpace = (c: string | undefined) => c === undefined || /\s/.test(c);

describe.each(['sample-600-id.txt', 'emoji-list.txt'])('%s at 4:5', (name) => {
  const text = fixture(name).replace(/\r\n?/g, '\n');
  const pages = layout(text, '4:5', measure);

  it('has pages within the size limits', () => {
    expect(pages.length).toBeGreaterThan(0);
    for (const page of pages) {
      expect(page.lines.length).toBeLessThanOrEqual(PAGE_METRICS['4:5'].linesPerPage);
      for (const line of page.lines) {
        expect(measure(line)).toBeLessThanOrEqual(PAGE_METRICS['4:5'].lineWidth);
      }
    }
  });

  it('gives back the original text when the pages are joined', () => {
    let pos = 0;
    for (const page of pages) {
      expect(text.slice(pos, page.start).trim()).toBe('');
      expect(page.text).toBe(text.slice(page.start, page.end).trim());
      pos = page.end;
    }
    expect(text.slice(pos).trim()).toBe('');
  });

  it('never starts or ends a page in the middle of a token', () => {
    for (const page of pages) {
      expect(isSpace(text[page.start - 1])).toBe(true);
      expect(isSpace(text[page.end - 1]) || page.end === text.length).toBe(true);
    }
  });

  it('keeps every line made of whole graphemes', () => {
    const joined = pages.flatMap((p) => p.lines).join('');
    expect(graphemes(joined).join('')).toBe(joined);
    const original = new Set(graphemes(text));
    for (const g of graphemes(joined)) expect(original.has(g)).toBe(true);
  });
});
