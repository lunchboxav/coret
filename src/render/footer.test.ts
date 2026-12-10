import { describe, expect, it } from 'vitest';
import { PAGE_METRICS } from '../layout/metrics';
import type { PageSize } from '../limits';
import { footerLayout, FOOTER_GAP, FOOTER_MIN_FONT_SIZE } from './footer';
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

  it.each([
    ['30 × W', 'W'.repeat(30), latin],
    ['30 wide emoji', '🏀'.repeat(30), wide],
  ])('keeps a 25-page footer with %s on one line without overlap', (_, name, measure) => {
    const f = footerLayout(24, 25, name, 'written in Coret', available, measure);
    const used = measure(f.right, f.fontSize) + measure(f.pageNumber!, f.fontSize) + FOOTER_GAP;
    expect(f.fontSize).toBeGreaterThanOrEqual(FOOTER_MIN_FONT_SIZE);
    expect(f.fontSize).toBeLessThanOrEqual(MARK_FONT_SIZE);
    if (f.fontSize > FOOTER_MIN_FONT_SIZE) expect(used).toBeLessThanOrEqual(available);
  });
});
