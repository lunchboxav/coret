import { describe, expect, it } from 'vitest';
import { ALT_TEXT_MAX } from '../limits';
import { fitAlt } from './fitAlt';

function words(length: number): string {
  // "abcd abcd abcd ..." cut to exactly `length` characters.
  return 'abcd '.repeat(Math.ceil(length / 5)).slice(0, length);
}

describe('fitAlt', () => {
  it('uses the X limit of 1,000 by default', () => {
    expect(ALT_TEXT_MAX).toBe(1000);
  });

  it('keeps 999 and 1,000 characters whole, with no notice', () => {
    for (const n of [999, 1000]) {
      const text = 'x'.repeat(n);
      expect(fitAlt(text)).toEqual({ text, cut: false });
    }
  });

  it('cuts 1,001 characters to 1,000 or fewer, at a whole word', () => {
    const text = words(1001);
    const { text: out, cut } = fitAlt(text);
    expect(cut).toBe(true);
    expect(out.length).toBeLessThanOrEqual(1000);
    expect(text.startsWith(out)).toBe(true);
    expect(out.endsWith('abcd')).toBe(true);
  });

  it('cuts before a word the limit lands in the middle of', () => {
    const text = 'hello wonderful world';
    expect(fitAlt(text, 10)).toEqual({ text: 'hello', cut: true });
  });

  it('keeps a word that ends exactly at the limit', () => {
    expect(fitAlt('hello world', 5)).toEqual({ text: 'hello', cut: true });
    expect(fitAlt('hello world again', 11)).toEqual({ text: 'hello world', cut: true });
  });

  it('drops trailing whitespace before the cut', () => {
    expect(fitAlt('one two   three', 9)).toEqual({ text: 'one two', cut: true });
    expect(fitAlt('one\n\ntwo three', 5)).toEqual({ text: 'one', cut: true });
  });

  it('cuts text with no spaces at the limit', () => {
    expect(fitAlt('abcdefghij', 4)).toEqual({ text: 'abcd', cut: true });
  });

  it('never splits an emoji at the boundary', () => {
    // "aaa" + family emoji (11 code units) + "b": a limit inside the emoji cuts before it.
    const family = '👨‍👩‍👧';
    const text = `aaa${family}b`;
    expect(fitAlt(text, 5)).toEqual({ text: 'aaa', cut: true });
    expect(fitAlt(text, 3 + family.length)).toEqual({ text: `aaa${family}`, cut: true });
    // A surrogate pair is never split either.
    expect(fitAlt('ab😀c', 3)).toEqual({ text: 'ab', cut: true });
  });

  it('falls back to a grapheme cut when the only whitespace is leading', () => {
    expect(fitAlt(' abcdefgh', 4)).toEqual({ text: ' abc', cut: true });
  });
});
