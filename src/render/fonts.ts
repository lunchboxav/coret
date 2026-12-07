import { PAGE_METRICS } from '../layout/metrics';
import { textFont } from './style';

/**
 * Waits until Inter is ready for `text`, so layout measures the real glyphs.
 * Never rejects: if fonts can't load, pages fall back to the system font.
 */
export async function fontsReady(text: string): Promise<void> {
  try {
    await document.fonts.load(textFont(PAGE_METRICS['4:5'].fontSize), text || 'Coret');
  } catch {
    // Fall back silently.
  }
}

let measureCtx: CanvasRenderingContext2D | null = null;

/** Measures text with the page font at full size. */
export function measureText(text: string): number {
  measureCtx ??= document.createElement('canvas').getContext('2d');
  if (!measureCtx) return text.length * PAGE_METRICS['4:5'].fontSize * 0.55;
  measureCtx.font = textFont(PAGE_METRICS['4:5'].fontSize);
  return measureCtx.measureText(text).width;
}
