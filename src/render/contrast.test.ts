import { describe, expect, it } from 'vitest';
import { contrast } from './contrast';

describe('contrast()', () => {
  it('gives 21:1 for black on white and 1:1 for a colour on itself, either order', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21, 5);
    expect(contrast('#6b675f', '#6b675f')).toBe(1);
  });

  it('matches the ratio the looks plan quotes for the Kertas muted colour', () => {
    expect(contrast('#6b675f', '#fbfaf7')).toBeCloseTo(5.4, 1);
  });
});
