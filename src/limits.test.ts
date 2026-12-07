import { describe, expect, it } from 'vitest';
import { ALT_TEXT_MAX, DEFAULT_PAGE_SIZE, MAX_SHARE_IMAGES, PAGE_SIZES } from './limits';

describe('limits', () => {
  it('keeps every page at least 1080 px wide', () => {
    for (const size of Object.values(PAGE_SIZES)) {
      expect(size.width).toBeGreaterThanOrEqual(1080);
    }
  });

  it('matches the approved X limits and default size', () => {
    expect(MAX_SHARE_IMAGES).toBe(20);
    expect(ALT_TEXT_MAX).toBe(1000);
    expect(DEFAULT_PAGE_SIZE).toBe('4:5');
    expect(PAGE_SIZES['4:5']).toEqual({ width: 1080, height: 1350 });
    expect(PAGE_SIZES['1:1']).toEqual({ width: 1080, height: 1080 });
    expect(PAGE_SIZES['9:16']).toEqual({ width: 1080, height: 1920 });
  });
});
