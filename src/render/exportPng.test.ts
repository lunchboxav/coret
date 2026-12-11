import { describe, expect, it } from 'vitest';
import type { Page } from '../layout/layout';
import type { PageSize } from '../limits';
import type { PageContext } from './drawPage';
import { exportPages, exportPng, type ExportCanvas } from './exportPng';

const page = (index: number, text = `page ${index}`): Page => ({
  index,
  lines: [text],
  text,
  start: 0,
  end: text.length,
});

interface FakeCanvas extends ExportCanvas {
  sizeAtExport?: { width: number; height: number };
  drawn: string[];
}

function fakeFactory(opts: { failAt?: number[]; noContext?: boolean } = {}) {
  const made: FakeCanvas[] = [];
  let live = 0;
  let maxLive = 0;
  const create = () => {
    const drawn: string[] = [];
    const ctx: PageContext = {
      fillStyle: '',
      font: '',
      textAlign: 'start',
      textBaseline: 'alphabetic',
      fillRect() {},
      measureText: (text: string) => ({ width: text.length * 20 }) as TextMetrics,
      fillText(text: string) {
        drawn.push(text);
      },
    };
    const n = made.length;
    live++;
    maxLive = Math.max(maxLive, live);
    const canvas: FakeCanvas = {
      width: 300,
      height: 150,
      drawn,
      getContext: () => (opts.noContext ? null : ctx),
      toBlob(cb) {
        canvas.sizeAtExport = { width: canvas.width, height: canvas.height };
        const fail = opts.failAt?.includes(n);
        queueMicrotask(() => {
          cb(fail ? null : new Blob([`png ${n}`], { type: 'image/png' }));
          live--;
        });
      },
    };
    made.push(canvas);
    return canvas;
  };
  return { create, made, maxLive: () => maxLive };
}

const EXPECTED: Record<PageSize, [number, number]> = {
  '4:5': [1080, 1350],
  '1:1': [1080, 1080],
  '9:16': [1080, 1920],
};

describe('exportPng', () => {
  it.each(Object.entries(EXPECTED))('exports %s at exactly %j', async (size, [w, h]) => {
    const f = fakeFactory();
    const blob = await exportPng(page(0), size as PageSize, 'id', f.create);
    expect(blob.type).toBe('image/png');
    expect(f.made[0].sizeAtExport).toEqual({ width: w, height: h });
  });

  it('draws the page text and the mark in the given language', async () => {
    const f = fakeFactory();
    await exportPng(page(0, 'Halo dunia'), '4:5', 'en', f.create);
    expect(f.made[0].drawn).toEqual(['Halo dunia', 'written in Coret']);
  });

  it('releases the canvas after exporting', async () => {
    const f = fakeFactory();
    await exportPng(page(0), '9:16', 'id', f.create);
    expect(f.made[0]).toMatchObject({ width: 0, height: 0 });
  });

  it('rejects when toBlob gives null, and still releases the canvas', async () => {
    const f = fakeFactory({ failAt: [0] });
    await expect(exportPng(page(0), '4:5', 'id', f.create)).rejects.toThrow(/toBlob/);
    expect(f.made[0]).toMatchObject({ width: 0, height: 0 });
  });

  it('rejects when there is no 2D context', async () => {
    const f = fakeFactory({ noContext: true });
    await expect(exportPng(page(0), '4:5', 'id', f.create)).rejects.toThrow(/context/);
    expect(f.made[0]).toMatchObject({ width: 0, height: 0 });
  });
});

describe('exportPages', () => {
  it('exports every page in order, one canvas at a time', async () => {
    const f = fakeFactory();
    const blobs = await exportPages([page(0), page(1), page(2)], '1:1', 'id', undefined, f.create);
    expect(await Promise.all(blobs!.map((b) => b.text()))).toEqual(['png 0', 'png 1', 'png 2']);
    expect(f.maxLive()).toBe(1);
  });

  it('stops and returns null once cancelled', async () => {
    const f = fakeFactory();
    let cancel = false;
    const run = exportPages([page(0), page(1), page(2)], '1:1', 'id', () => cancel, f.create);
    cancel = true;
    expect(await run).toBeNull();
    expect(f.made.length).toBeLessThanOrEqual(1);
  });

  it('rejects when any page fails', async () => {
    const f = fakeFactory({ failAt: [1] });
    await expect(
      exportPages([page(0), page(1), page(2)], '4:5', 'id', undefined, f.create),
    ).rejects.toThrow();
    expect(f.made).toHaveLength(2);
  });
});
