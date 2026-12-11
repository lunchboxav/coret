import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { fitText, FIT_FONT_SIZES } from './fit';
import { layout, type Measure } from './layout';
import { FONT_SIZE, PAGE_METRICS } from './metrics';
import { graphemes } from './tokens';
import breaks from './main-breaks.json' with { type: 'json' };

const fixture = (name: string) =>
  readFileSync(fileURLToPath(new URL(`../../.factory/fixtures/${name}`, import.meta.url)), 'utf8');

// Rough real-size widths, as in fixture.test.ts.
const { fontSize } = PAGE_METRICS['4:5'];
const measure: Measure = (s) =>
  graphemes(s).reduce(
    (w, g) => w + (/\p{Extended_Pictographic}/u.test(g) ? 1.2 : 0.55) * fontSize,
    0,
  );

const SIZES = ['4:5', '1:1', '9:16'] as const;

describe('fitText', () => {
  it.each(SIZES)('"Halo" at %s gets the largest size that fits on one page', (size) => {
    const fit = fitText('Halo', size, measure);
    expect(fit.pages).toHaveLength(1);
    expect(fit.fontSize).toBe(FIT_FONT_SIZES[FIT_FONT_SIZES.length - 1]);
    expect(fit.lineHeight).toBe(Math.round(fit.fontSize * 1.5));
  });

  it.each(SIZES)("a note that exactly fills one page at %s stays at today's size", (size) => {
    // Grow the text one word at a time until one more word would spill onto a second page.
    const words = fixture('sample-600-id.txt').split(/\s+/);
    let full = '';
    for (let n = 1; n <= words.length; n++) {
      const text = words.slice(0, n).join(' ');
      if (layout(text, size, measure).length > 1) break;
      full = text;
    }
    expect(layout(full + ' ' + words[full.split(' ').length], size, measure).length).toBe(2);
    const fit = fitText(full, size, measure);
    expect(fit.pages).toHaveLength(1);
    expect(fit.fontSize).toBe(FONT_SIZE);
  });

  it.each(SIZES)('adding text to a short note shrinks it step by step at %s', (size) => {
    const words = fixture('sample-600-id.txt').split(/\s+/);
    let previous = Infinity;
    for (let n = 1; n <= 80; n++) {
      const fit = fitText(words.slice(0, n).join(' '), size, measure);
      if (fit.pages.length > 1) break;
      expect(fit.fontSize).toBeLessThanOrEqual(previous);
      expect(fit.fontSize).toBeGreaterThanOrEqual(FONT_SIZE);
      previous = fit.fontSize;
    }
  });

  for (const f of ['sample-600-id.txt', 'emoji-list.txt']) {
    it.each(SIZES)(`${f} at %s keeps main's page count and breaks`, (size) => {
      const fit = fitText(fixture(f), size, measure);
      const expected = (breaks.breaks as Record<string, number[][]>)[`${f} ${size}`];
      expect(fit.pages.map((p) => [p.start, p.end])).toEqual(expected);
      if (expected.length > 1) {
        expect(fit.fontSize).toBe(FONT_SIZE);
        expect(fit.pages).toEqual(layout(fixture(f), size, measure));
      }
    });
  }

  it.each(SIZES)('a long URL alone at %s grows but stays on one page, wrapped', (size) => {
    const url = 'https://contoh.id/' + 'bagian-yang-panjang/'.repeat(6) + 'akhir';
    const fit = fitText(url, size, measure);
    expect(fit.pages).toHaveLength(1);
    expect(fit.pages[0].lines.join('')).toBe(url);
  });

  it('returns no pages for empty or blank text', () => {
    expect(fitText('', '4:5', measure).pages).toEqual([]);
    expect(fitText('  \n\n ', '4:5', measure).pages).toEqual([]);
  });
});
