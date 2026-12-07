// The only place Coret's limits live (conventions.md).

export type PageSize = '4:5' | '1:1' | '9:16';

export const PAGE_SIZES: Record<PageSize, { width: number; height: number }> = {
  '4:5': { width: 1080, height: 1350 },
  '1:1': { width: 1080, height: 1080 },
  '9:16': { width: 1080, height: 1920 },
};

export const DEFAULT_PAGE_SIZE: PageSize = '4:5';

/** Most images X takes in one post (decisions/2026-12-07-x-limits.md). */
export const MAX_SHARE_IMAGES = 20;

/** Most characters X takes as alt text for one image. */
export const ALT_TEXT_MAX = 1000;
