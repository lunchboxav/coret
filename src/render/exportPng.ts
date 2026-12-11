import type { Lang, Look } from '../anon/settings';
import { DEFAULT_LOOK } from './looks';
import type { Page } from '../layout/layout';
import { PAGE_METRICS } from '../layout/metrics';
import type { PageSize } from '../limits';
import {
  DEFAULT_FOOTER,
  DEFAULT_TYPOGRAPHY,
  drawPage,
  type FooterInfo,
  type PageContext,
  type Typography,
} from './drawPage';

/** The part of HTMLCanvasElement export uses, so tests can pass a fake. */
export interface ExportCanvas {
  width: number;
  height: number;
  getContext(type: '2d'): PageContext | null;
  toBlob(callback: BlobCallback, type?: string): void;
}

export type CanvasFactory = () => ExportCanvas;

const browserCanvas: CanvasFactory = () =>
  document.createElement('canvas') as unknown as ExportCanvas;

/**
 * Draws one page with the same drawPage as the preview onto a fresh canvas of exactly
 * the export size, and returns it as a PNG. The canvas is released before returning.
 */
export async function exportPng(
  page: Page,
  size: PageSize,
  lang: Lang,
  createCanvas: CanvasFactory = browserCanvas,
  typography: Typography = DEFAULT_TYPOGRAPHY,
  footer: FooterInfo = DEFAULT_FOOTER,
  look: Look = DEFAULT_LOOK,
): Promise<Blob> {
  const { width, height } = PAGE_METRICS[size];
  const canvas = createCanvas();
  try {
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    drawPage(ctx, page, size, lang, typography, footer, look);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas toBlob returned null'));
      }, 'image/png');
    });
  } finally {
    // iOS keeps canvas memory until the canvas shrinks, so free it before the next page.
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * Exports pages one at a time, so only one export canvas exists at once.
 * Returns null if `cancelled()` turns true between pages.
 */
export async function exportPages(
  pages: readonly Page[],
  size: PageSize,
  lang: Lang,
  cancelled: () => boolean = () => false,
  createCanvas: CanvasFactory = browserCanvas,
  typography: Typography = DEFAULT_TYPOGRAPHY,
  name = '',
  look: Look = DEFAULT_LOOK,
): Promise<Blob[] | null> {
  const blobs: Blob[] = [];
  for (const page of pages) {
    if (cancelled()) return null;
    blobs.push(
      await exportPng(
        page,
        size,
        lang,
        createCanvas,
        typography,
        { pageCount: pages.length, name },
        look,
      ),
    );
  }
  return cancelled() ? null : blobs;
}
