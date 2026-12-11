import { describe, expect, it } from 'vitest';
import { PAGE_METRICS } from '../layout/metrics';
import type { PageSize } from '../limits';
import { footerLayout, FOOTER_GAP } from './footer';
import { MARK_FONT_SIZE } from './style';

const SIZES: PageSize[] = ['4:5', '1:1', '9:16'];

// Widths per character at 1 px, scaled by font size.
const latin = (text: string, size: number) => [...text].length * size * 0.6;
const wide = (text: string, size: number) =>
  [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].length * size * 1.1;

describe.each(SIZES)('footerLayout at %s', (size) => {
  const m = PAGE_METRICS[size];
  const available = m.width - 2 * m.paddingX;

  it('puts nothing where the name would go when it is empty or only spaces', () => {
    for (const name of ['', '   ']) {
      const f = footerLayout(0, 1, name, 'ditulis di Coret', available, latin);
      expect(f.right).toBe('ditulis di Coret');
      expect(f.pageNumber).toBeNull();
      expect(f.fontSize).toBe(MARK_FONT_SIZE);
    }
  });

  it('shows the name exactly as typed, beside the mark', () => {
    expect(footerLayout(1, 3, 'Didit 🏀', 'ditulis di Coret', available, latin).right).toBe(
      'Didit 🏀 · ditulis di Coret',
    );
    expect(footerLayout(1, 3, '  @kotakmakan ', 'ditulis di Coret', available, latin).right).toBe(
      '@kotakmakan · ditulis di Coret',
    );
  });

  it('numbers pages "n/total" only when there is more than one page', () => {
    expect(footerLayout(0, 3, '', 'ditulis di Coret', available, latin).pageNumber).toBe('1/3');
    expect(footerLayout(24, 25, '', 'ditulis di Coret', available, latin).pageNumber).toBe('25/25');
  });

  describe.each([
    ['ID', 'ditulis di Coret'],
    ['EN', 'written in Coret'],
  ])('in %s', (_, mark) => {
    it.each([
      ['30 × W', 'W'.repeat(30)],
      ['30 × 🏀', '🏀'.repeat(30)],
      ['30 × 👨‍👩‍👧‍👦', '👨‍👩‍👧‍👦'.repeat(30)],
    ])('keeps a 30-character name of %s on one line without overlap', (__, name) => {
      // With a page number (last page of 25 and of 3) and without one (one-page note).
      for (const [index, pageCount] of [
        [24, 25],
        [2, 3],
        [0, 1],
      ]) {
        const f = footerLayout(index, pageCount, name, mark, available, wide);
        const used =
          wide(f.right, f.fontSize) +
          (f.pageNumber === null ? 0 : wide(f.pageNumber, f.fontSize) + FOOTER_GAP);
        expect(f.fontSize).toBeGreaterThan(0);
        expect(f.fontSize).toBeLessThanOrEqual(MARK_FONT_SIZE);
        expect(used).toBeLessThanOrEqual(available);
        expect(f.right).toBe(`${name} · ${mark}`);
      }
    });
  });
});
