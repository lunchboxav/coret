import { describe, expect, it } from 'vitest';
import { contrast } from './contrast';
import { DEFAULT_LOOK, LOOKS } from './looks';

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
