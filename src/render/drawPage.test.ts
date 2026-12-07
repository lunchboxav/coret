import { describe, expect, it } from 'vitest';
import type { Page } from '../layout/layout';
import { PAGE_METRICS } from '../layout/metrics';
import type { PageSize } from '../limits';
import { drawPage, type PageContext } from './drawPage';
import { MARK_FONT_SIZE } from './style';

interface Call {
  text: string;
  x: number;
  y: number;
  font: string;
  align: CanvasTextAlign;
  baseline: CanvasTextBaseline;
}

// Records fillText calls. Widths are a generous 0.6 em per character.
function recorder() {
  const calls: Call[] = [];
  const ctx: PageContext = {
    fillStyle: '',
    font: '',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    fillRect() {},
    fillText(text: string, x: number, y: number) {
      calls.push({ text, x, y, font: ctx.font, align: ctx.textAlign, baseline: ctx.textBaseline });
    },
  };
  return { ctx, calls };
}

function fontSize(font: string) {
  return Number(/(\d+)px/.exec(font)![1]);
}

function box(call: Call) {
  const size = fontSize(call.font);
  const width = call.text.length * size * 0.6;
  const left = call.align === 'right' ? call.x - width : call.x;
  const top = call.baseline === 'middle' ? call.y - size * 0.6 : call.y;
  // Descenders and line spacing included.
  const bottom = call.baseline === 'middle' ? call.y + size * 0.6 : call.y + size * 1.25;
  return { left, right: left + width, top, bottom };
}

const SIZES: PageSize[] = ['4:5', '1:1', '9:16'];

function fullPage(size: PageSize): Page {
  const lines = Array.from({ length: PAGE_METRICS[size].linesPerPage }, () => 'g'.repeat(32));
  return { index: 0, lines, text: lines.join('\n'), start: 0, end: 0 };
}

describe.each(SIZES)('drawPage at %s', (size) => {
  const m = PAGE_METRICS[size];

  it('keeps every line of a full page out of the mark band and away from the mark', () => {
    const { ctx, calls } = recorder();
    drawPage(ctx, fullPage(size), size, 'id');
    const mark = calls[calls.length - 1];
    const lines = calls.slice(0, -1);
    expect(lines).toHaveLength(m.linesPerPage);

    const bandTop = m.height - m.markBand;
    const markBox = box(mark);
    expect(markBox.top).toBeGreaterThanOrEqual(bandTop);
    expect(markBox.bottom).toBeLessThanOrEqual(m.height);
    for (const line of lines) {
      const b = box(line);
      expect(b.bottom).toBeLessThanOrEqual(bandTop);
      const overlaps =
        b.left < markBox.right &&
        markBox.left < b.right &&
        b.top < markBox.bottom &&
        markBox.top < b.bottom;
      expect(overlaps).toBe(false);
    }
  });

  it('draws the mark small, in the bottom-right corner', () => {
    const { ctx, calls } = recorder();
    drawPage(ctx, fullPage(size), size, 'id');
    const mark = calls[calls.length - 1];
    expect(fontSize(mark.font)).toBe(MARK_FONT_SIZE);
    expect(mark.align).toBe('right');
    expect(mark.x).toBe(m.width - m.paddingX);
  });
});

describe('drawPage', () => {
  const page: Page = {
    index: 0,
    lines: ['halo', '', 'dunia'],
    text: 'halo\n\ndunia',
    start: 0,
    end: 0,
  };

  it('writes the mark in the chosen language, with no domain', () => {
    for (const [lang, text] of [
      ['id', 'ditulis di Coret'],
      ['en', 'written in Coret'],
    ] as const) {
      const { ctx, calls } = recorder();
      drawPage(ctx, page, '4:5', lang);
      expect(calls[calls.length - 1].text).toBe(text);
    }
  });

  it('draws only the note text and the mark, with no page number', () => {
    const { ctx, calls } = recorder();
    drawPage(ctx, { ...page, index: 4 }, '4:5', 'id');
    expect(calls.map((c) => c.text)).toEqual(['halo', 'dunia', 'ditulis di Coret']);
  });
});
