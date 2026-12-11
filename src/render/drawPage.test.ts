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
    measureText: (text: string) =>
      ({ width: text.length * fontSize(ctx.font) * 0.6 }) as TextMetrics,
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

describe('drawPage footer and typography (M1-T13a)', () => {
  const page: Page = { index: 1, lines: ['halo'], text: 'halo', start: 0, end: 4 };

  it('draws the page number on the left and name · mark on the right for multi-page notes', () => {
    const { ctx, calls } = recorder();
    drawPage(ctx, page, '4:5', 'id', undefined, { pageCount: 3, name: 'Didit' });
    const footer = calls.slice(1);
    expect(footer.map((c) => c.text)).toEqual(['Didit · ditulis di Coret', '2/3']);
    expect(footer[0].align).toBe('right');
    expect(footer[1].align).toBe('left');
    expect(footer[1].x).toBe(PAGE_METRICS['4:5'].paddingX);
  });

  it('draws no page number on a one-page note, and only the mark without a name', () => {
    const { ctx, calls } = recorder();
    drawPage(ctx, { ...page, index: 0 }, '4:5', 'id', undefined, { pageCount: 1, name: '  ' });
    expect(calls.map((c) => c.text)).toEqual(['halo', 'ditulis di Coret']);
  });

  it('draws the note text at the fitted size', () => {
    const { ctx, calls } = recorder();
    drawPage(ctx, page, '4:5', 'id', { fontSize: 120, lineHeight: 180 });
    expect(fontSize(calls[0].font)).toBe(120);
    expect(calls[0].y).toBe(PAGE_METRICS['4:5'].paddingTop + (180 - 120) / 2);
  });
});

describe('drawPage looks', () => {
  function styleRecorder() {
    const fills: { op: 'rect' | 'text'; text?: string; style: string }[] = [];
    const ctx: PageContext = {
      fillStyle: '',
      font: '',
      textAlign: 'start',
      textBaseline: 'alphabetic',
      fillRect() {
        fills.push({ op: 'rect', style: String(ctx.fillStyle) });
      },
      measureText: (text: string) => ({ width: text.length * 10 }) as TextMetrics,
      fillText(text: string) {
        fills.push({ op: 'text', text, style: String(ctx.fillStyle) });
      },
    };
    return { ctx, fills };
  }

  const page: Page = { index: 1, lines: ['Halo dunia'], text: 'Halo dunia', start: 0, end: 0 };

  it.each(['kertas', 'gelap', 'hijau'] as const)(
    '%s paints its background, text colour and muted footer colour',
    async (look) => {
      const { LOOKS } = await import('./looks');
      const { ctx, fills } = styleRecorder();
      drawPage(ctx, page, '4:5', 'id', undefined, { pageCount: 3, name: 'Didit' }, look);
      expect(fills[0]).toEqual({ op: 'rect', style: LOOKS[look].background });
      const texts = fills.filter((f) => f.op === 'text');
      expect(texts.find((f) => f.text === 'Halo dunia')?.style).toBe(LOOKS[look].text);
      expect(texts.find((f) => f.text === '2/3')?.style).toBe(LOOKS[look].muted);
      expect(texts.find((f) => f.text?.startsWith('Didit'))?.style).toBe(LOOKS[look].muted);
      expect(texts).toHaveLength(3);
    },
  );

  it('draws the default look, Kertas, when no look is given', async () => {
    const { LOOKS } = await import('./looks');
    const { ctx, fills } = styleRecorder();
    drawPage(ctx, page, '4:5', 'id');
    expect(fills[0].style).toBe(LOOKS.kertas.background);
  });
});
