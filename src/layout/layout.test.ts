import { describe, expect, it } from 'vitest';
import { layout, type Measure } from './layout';
import { graphemes } from './tokens';

// 10 px per grapheme, 20 graphemes per line, 4 lines per page.
const measure: Measure = (s) => graphemes(s).length * 10;
const tiny = { lineWidth: 200, linesPerPage: 4 };
const pages = (text: string) => layout(text, '4:5', measure, tiny);
const lines = (text: string) => pages(text).map((p) => p.lines);

describe('layout', () => {
  it('breaks at a paragraph end when one fits on the page', () => {
    const text =
      'satu dua tiga empat lima enam.\n' +
      'tujuh delapan sembilan sepuluh sebelas dua belas tiga belas';
    // Paragraph 1 takes 2 lines, paragraph 2 takes 3: 5 lines > 4, so break after paragraph 1.
    expect(lines(text)).toEqual([
      ['satu dua tiga empat', 'lima enam.'],
      ['tujuh delapan', 'sembilan sepuluh', 'sebelas dua belas', 'tiga belas'],
    ]);
  });

  it('breaks at the last sentence end when no paragraph end fits', () => {
    const text =
      'aaaa bbbb cccc dddd eeee ffff gggg. hhhh iiii jjjj kkkk llll mmmm nnnn oooo pppp qqqq';
    const result = pages(text);
    expect(result[0].lines).toEqual(['aaaa bbbb cccc dddd', 'eeee ffff gggg.']);
    expect(result[0].text).toBe('aaaa bbbb cccc dddd eeee ffff gggg.');
    // The rest of the line moves to the next page and is wrapped again from there.
    expect(result[1].lines[0]).toBe('hhhh iiii jjjj kkkk');
  });

  it('breaks after the last whole word when there is no paragraph or sentence end', () => {
    const words = Array.from({ length: 20 }, (_, i) => `kata${i}`).join(' ');
    const result = pages(words);
    expect(result.length).toBeGreaterThan(1);
    expect(result[0].lines).toHaveLength(4);
    const rejoined = result.map((p) => p.text).join(' ');
    expect(rejoined).toBe(words);
    for (const p of result) for (const w of p.text.split(' ')) expect(w).toMatch(/^kata\d+$/);
  });

  it('keeps blank lines and paragraph breaks', () => {
    expect(lines('satu\n\ndua\ntiga')).toEqual([['satu', '', 'dua', 'tiga']]);
  });

  it('wraps a URL longer than a line within one page, never across pages', () => {
    const url = 'https://contoh.example.com/sebuah/jalan/yang/panjang';
    expect(lines(`lihat ${url} ya`)).toEqual([
      ['lihat', 'https://contoh.examp', 'le.com/sebuah/jalan/', 'yang/panjang ya'],
    ]);
    // Three lines before it: the URL would straddle the page end, so it moves whole.
    const result = pages(`aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jjjj kkkk llll mmmm ${url}`);
    expect(result).toHaveLength(2);
    expect(result[1].text).toBe(url);
    expect(result[1].lines.join('')).toBe(url);
  });

  it('wraps a long word within one page, never across pages', () => {
    const word = 'x'.repeat(45);
    const result = pages(`aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jjjj ${word}`);
    expect(result.map((p) => p.lines)).toEqual([
      ['aaaa bbbb cccc dddd', 'eeee ffff gggg hhhh', 'iiii jjjj'],
      ['x'.repeat(20), 'x'.repeat(20), 'x'.repeat(5)],
    ]);
  });

  it('breaks a run longer than a whole page at the page end', () => {
    const word = 'y'.repeat(100);
    const result = pages(word);
    expect(result.map((p) => p.lines.length)).toEqual([4, 1]);
    expect(result.map((p) => p.text).join('')).toBe(word);
  });

  it('never splits the family emoji or flags across lines', () => {
    const family = '👨‍👩‍👧‍👦';
    expect(lines(`${'a'.repeat(19)} ${family}`)).toEqual([['a'.repeat(19), family]]);
    expect(lines(`${'a'.repeat(18)} ${family}`)).toEqual([[`${'a'.repeat(18)} ${family}`]]);

    const flags = '🇮🇩'.repeat(25) + '🇯🇵'.repeat(10);
    const result = lines(flags).flat();
    expect(result.join('')).toBe(flags);
    for (const line of result) expect(line).toMatch(/^(🇮🇩|🇯🇵)+$/u);
  });

  it('gives no pages for empty or whitespace-only text', () => {
    expect(pages('')).toEqual([]);
    expect(pages('  \n\n ')).toEqual([]);
  });

  it('gives exactly one page for one short word', () => {
    expect(pages('halo')).toEqual([{ index: 0, lines: ['halo'], text: 'halo', start: 0, end: 4 }]);
  });

  it('does not make an empty last page from trailing blank lines', () => {
    expect(lines('satu dua\n\n\n\n\n\n\n\n\n')).toEqual([['satu dua']]);
    expect(lines('a\nb\nc\nd\n\n\n\n\n')).toEqual([['a', 'b', 'c', 'd']]);
  });

  it('drops blank lines at the start of a page', () => {
    expect(lines('a\nb\nc\nd\n\n\ne')).toEqual([['a', 'b', 'c', 'd'], ['e']]);
  });

  it('changes the page count as text is added and removed', () => {
    const base = 'satu dua tiga empat lima enam tujuh.';
    const more = `${base}\n${base}\n${base}`;
    expect(pages(base)).toHaveLength(1);
    expect(pages(more).length).toBeGreaterThan(1);
    expect(pages(base)).toHaveLength(1);
  });

  it('numbers pages in order', () => {
    const text = Array.from({ length: 12 }, (_, i) => `paragraf ${i}.`).join('\n');
    expect(pages(text).map((p) => p.index)).toEqual([0, 1, 2]);
  });
});
