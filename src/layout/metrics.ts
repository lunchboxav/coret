import { PAGE_SIZES, type PageSize } from '../limits';

/** The text box of one page, shared by the layout engine and the renderer (M1-T5). */
export interface LayoutMetrics {
  /** Widest a line may be, in the same units the measurer returns. */
  lineWidth: number;
  /** Most lines one page holds, after removing the mark band. */
  linesPerPage: number;
}

export interface PageMetrics extends LayoutMetrics {
  width: number;
  height: number;
  fontSize: number;
  lineHeight: number;
  paddingX: number;
  paddingTop: number;
  /** Space kept free at the bottom for the mark (R10). Text never enters it. */
  markBand: number;
}

export const FONT_SIZE = 44;
export const LINE_HEIGHT = 66;
export const PADDING_X = 96;
export const PADDING_TOP = 112;
export const MARK_BAND = 112;

function metricsFor(size: PageSize): PageMetrics {
  const { width, height } = PAGE_SIZES[size];
  return {
    width,
    height,
    fontSize: FONT_SIZE,
    lineHeight: LINE_HEIGHT,
    paddingX: PADDING_X,
    paddingTop: PADDING_TOP,
    markBand: MARK_BAND,
    lineWidth: width - 2 * PADDING_X,
    linesPerPage: Math.floor((height - PADDING_TOP - MARK_BAND) / LINE_HEIGHT),
  };
}

export const PAGE_METRICS: Record<PageSize, PageMetrics> = {
  '4:5': metricsFor('4:5'),
  '1:1': metricsFor('1:1'),
  '9:16': metricsFor('9:16'),
};
