import type { PageSize } from '../limits';
import { layout, type Measure, type Page } from './layout';
import {
  FONT_SIZE,
  LINE_HEIGHT,
  MARK_BAND,
  PADDING_TOP,
  PAGE_METRICS,
  type LayoutMetrics,
} from './metrics';

/** Sizes a one-page note can grow to (M1-T13a). Today's 44 px stays the floor (P4). */
export const FIT_FONT_SIZES = [52, 60, 72, 88, 104, 120] as const;

/** Larger glyphs can come out slightly wider than the scaled width; keep 1% spare. */
const SAFETY = 0.99;

export interface Fit {
  pages: Page[];
  fontSize: number;
  lineHeight: number;
}

export function lineHeightFor(fontSize: number): number {
  return Math.round(fontSize * 1.5);
}

/** The metrics `layout()` uses to lay text out as if it were drawn at `fontSize`. */
export function metricsAt(size: PageSize, fontSize: number): LayoutMetrics {
  const m = PAGE_METRICS[size];
  const lineHeight = lineHeightFor(fontSize);
  return {
    lineWidth: ((m.lineWidth * FONT_SIZE) / fontSize) * SAFETY,
    linesPerPage: Math.floor((m.height - PADDING_TOP - MARK_BAND) / lineHeight),
  };
}

/**
 * Lays the text out and picks its text size (pure: no DOM, no canvas).
 * Notes of more than one page keep today's size and breaks exactly. A one-page
 * note gets the largest size that still fits on one page. Empty text gives no pages.
 */
export function fitText(text: string, size: PageSize, measure: Measure): Fit {
  const base = layout(text, size, measure);
  const today: Fit = { pages: base, fontSize: FONT_SIZE, lineHeight: LINE_HEIGHT };
  if (base.length !== 1) return today;

  const sizes = FIT_FONT_SIZES;
  let lo = 0;
  let hi = sizes.length - 1;
  let best = today;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const fontSize = sizes[mid];
    const pages = layout(text, size, measure, metricsAt(size, fontSize));
    if (pages.length === 1) {
      best = { pages, fontSize, lineHeight: lineHeightFor(fontSize) };
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}
