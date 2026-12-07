import { MAX_SHARE_IMAGES } from '../limits';

/** Gap between download clicks, so the browser doesn't drop any of them. */
export const DOWNLOAD_GAP_MS = 200;

/** The smallest valid PNG (1×1), used only to ask the browser whether it can share files. */
const PROBE_PNG = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  ),
  (c) => c.charCodeAt(0),
);

/** `coret-01.png`, `coret-02.png`…, padded to at least two digits, or more when there are 100+ files. */
export function fileName(index: number, total: number): string {
  const digits = Math.max(2, String(total).length);
  return `coret-${String(index + 1).padStart(digits, '0')}.png`;
}

export function toFiles(blobs: Blob[]): File[] {
  return blobs.map((blob, i) => new File([blob], fileName(i, blobs.length), { type: 'image/png' }));
}

/** True when this browser's share sheet takes image files. */
export function canShareFiles(nav: Navigator = navigator): boolean {
  try {
    const probe = new File([PROBE_PNG], 'coret-probe.png', { type: 'image/png' });
    return typeof nav.share === 'function' && nav.canShare?.({ files: [probe] }) === true;
  } catch {
    return false;
  }
}

/** Whether a note with this many pages can go through the share sheet in one post. */
export function fitsOnePost(pageCount: number): boolean {
  return pageCount >= 1 && pageCount <= MAX_SHARE_IMAGES;
}

export type ShareOutcome = 'shared' | 'cancelled';

/**
 * Opens the share sheet with every image, in page order. Call it straight from the tap:
 * `navigator.share` runs before the first await, so the browser still sees the user gesture.
 * Cancelling the sheet resolves to 'cancelled'; any other failure rejects.
 */
export async function share(blobs: Blob[], nav: Navigator = navigator): Promise<ShareOutcome> {
  try {
    await nav.share({ files: toFiles(blobs) });
    return 'shared';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    if ((error as { name?: unknown } | null)?.name === 'AbortError') return 'cancelled';
    throw error;
  }
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Saves every image, named in page order: one object URL and `<a download>` per file,
 * clicked one after another with a short gap, each URL revoked after its gap.
 */
export async function download(
  blobs: Blob[],
  doc: Document = document,
  gapMs: number = DOWNLOAD_GAP_MS,
): Promise<void> {
  for (const [i, blob] of blobs.entries()) {
    const url = URL.createObjectURL(blob);
    const link = doc.createElement('a');
    link.href = url;
    link.download = fileName(i, blobs.length);
    link.hidden = true;
    doc.body.append(link);
    try {
      link.click();
      await wait(gapMs);
    } finally {
      link.remove();
      URL.revokeObjectURL(url);
    }
  }
}
