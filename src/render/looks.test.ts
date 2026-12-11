import { describe, expect, it } from 'vitest';
import { DEFAULT_LOOK, LOOKS } from './looks';

/** WCAG 2.x relative luminance of a #rrggbb colour. */
function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('looks', () => {
  it('offers Kertas, Gelap and Hijau, with Kertas as the default', () => {
    expect(Object.keys(LOOKS)).toEqual(['kertas', 'gelap', 'hijau']);
    expect(DEFAULT_LOOK).toBe('kertas');
  });

  it('uses the shades from the plan', () => {
    expect(LOOKS.kertas).toEqual({ background: '#fbfaf7', text: '#2b2b2b', muted: '#6b675f' });
    expect(LOOKS.gelap).toEqual({ background: '#191a17', text: '#ecebe6', muted: '#a9a79f' });
    expect(LOOKS.hijau).toEqual({ background: '#0f5c3a', text: '#ffffff', muted: '#cfe6d8' });
  });

  it.each(Object.entries(LOOKS))(
    '%s: note text, mark, page number and name are at least 4.5:1 against the background',
    (_look, colours) => {
      expect(contrast(colours.text, colours.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(colours.muted, colours.background)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
