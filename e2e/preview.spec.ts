import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import id from '../src/i18n/id.json' with { type: 'json' };
import { openPreview } from './helpers';

const sample = readFileSync(
  fileURLToPath(new URL('../.factory/fixtures/sample-600-id.txt', import.meta.url)),
  'utf8',
);

const squash = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Ink in the bottom band of the first preview page. */
async function bandInk(page: Page) {
  return page
    .locator('canvas.page-canvas')
    .first()
    .evaluate((el) => {
      const canvas = el as HTMLCanvasElement;
      const ctx = canvas.getContext('2d')!;
      const band = ctx.getImageData(0, canvas.height - 112, canvas.width, 112).data;
      const bg = [band[0], band[1], band[2]];
      let leftmost = canvas.width;
      let rightmost = -1;
      let leftHalf = false;
      let middle = false;
      for (let i = 0; i < band.length; i += 4) {
        const differs = Math.abs(band[i] - bg[0]) + Math.abs(band[i + 1] - bg[1]) > 30;
        if (!differs) continue;
        const x = (i / 4) % canvas.width;
        leftmost = Math.min(leftmost, x);
        rightmost = Math.max(rightmost, x);
        if (x < canvas.width / 2) leftHalf = true;
        if (x > canvas.width * 0.3 && x < canvas.width * 0.55) middle = true;
      }
      return { leftmost, rightmost, leftHalf, middle };
    });
}

async function pageCount(page: Page) {
  const preview = page.locator('section.preview');
  await expect(preview).toHaveAttribute('data-page-count', /[1-9]/);
  const count = Number(await preview.getAttribute('data-page-count'));
  await expect(page.locator('canvas.page-canvas')).toHaveCount(count);
  return count;
}

async function canvasSize(page: Page) {
  const canvas = page.locator('canvas.page-canvas').first();
  return {
    width: Number(await canvas.getAttribute('width')),
    height: Number(await canvas.getAttribute('height')),
  };
}

function sizeButton(page: Page, key: 'size.4:5.name' | 'size.1:1.name' | 'size.9:16.name') {
  return page.getByRole('button', { name: id[key] });
}

test.describe('page preview', () => {
  test('shows every page of the sample, in order', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.preview-empty')).toHaveText(id['preview.empty']);
    await page.locator('textarea#note').fill(sample);

    const count = await pageCount(page);
    expect(count).toBeGreaterThan(1);
    await openPreview(page);
    const canvases = page.locator('canvas.page-canvas');
    await expect(canvases.first()).toBeVisible();
    const indexes = await canvases.evaluateAll((els) => els.map((el) => el.dataset.index));
    expect(indexes).toEqual(Array.from({ length: count }, (_, i) => String(i)));
    const labels = await canvases.evaluateAll((els) => els.map((el) => el.ariaLabel ?? ''));
    expect(squash(labels.join(' '))).toBe(squash(sample));
    expect(await page.evaluate(() => document.fonts.check('400 44px CoretInter'))).toBe(true);
  });

  test('updates after typing stops', async ({ page }) => {
    await page.goto('/');
    const note = page.locator('textarea#note');
    await note.fill('Satu.');
    await expect(page.locator('canvas.page-canvas')).toHaveCount(1);
    await note.fill(sample);
    await expect.poll(() => page.locator('canvas.page-canvas').count()).toBeGreaterThan(1);
    await note.fill('');
    await expect(page.locator('canvas.page-canvas')).toHaveCount(0);
    // The empty hint is in the preview view, which can't be opened with an empty note
    // since M1-T15 (the button asks for text instead), so check it's there, not shown.
    await expect(page.locator('.preview-empty')).toHaveText(id['preview.empty']);
    await expect(page.locator('.preview-button')).toHaveAttribute('aria-disabled', 'true');
  });

  test('starts at 4:5, changes shape and page count with the size, and keeps it after a reload', async ({
    page,
  }) => {
    await page.goto('/');
    // The size picker is in the preview view (M1-T15), which opens once there's text.
    await page.locator('textarea#note').fill(sample);
    await openPreview(page);
    await expect(sizeButton(page, 'size.4:5.name')).toHaveAttribute('aria-pressed', 'true');

    const portrait = await pageCount(page);
    expect(await canvasSize(page)).toEqual({ width: 1080, height: 1350 });

    await sizeButton(page, 'size.1:1.name').click();
    await expect(page.locator('canvas.page-canvas').first()).toHaveAttribute('height', '1080');
    const square = await pageCount(page);
    expect(square).toBeGreaterThan(portrait);

    await sizeButton(page, 'size.9:16.name').click();
    await expect(page.locator('canvas.page-canvas').first()).toHaveAttribute('height', '1920');
    const story = await pageCount(page);
    expect(story).toBeLessThan(portrait);

    await page.reload();
    await openPreview(page);
    await expect(sizeButton(page, 'size.9:16.name')).toHaveAttribute('aria-pressed', 'true');
    await expect(sizeButton(page, 'size.4:5.name')).toHaveAttribute('aria-pressed', 'false');
  });

  test('draws the mark near the bottom-right corner, and on a one-page note nothing else in the band', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('textarea#note').fill('Halo');
    await pageCount(page);
    await expect(page.locator('canvas.page-canvas')).toHaveCount(1);
    const ink = await bandInk(page);
    expect(ink.rightmost).toBeGreaterThan(540);
    expect(ink.rightmost).toBeLessThan(1080);
    expect(ink.leftHalf).toBe(false);
  });

  // M1-T13a: a multi-page note also shows its page number on the left of the band (P5).
  test('draws the mark on the right and the page number on the left of the band on a multi-page note', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('textarea#note').fill(sample);
    const count = await pageCount(page);
    expect(count).toBeGreaterThan(1);
    const ink = await bandInk(page);
    expect(ink.rightmost).toBeGreaterThan(540);
    expect(ink.leftHalf).toBe(true);
    expect(ink.leftmost).toBeGreaterThanOrEqual(96);
    // Nothing between the page number and the mark: the middle of the band stays empty.
    expect(ink.middle).toBe(false);
  });

  test.describe('at 360 px wide', () => {
    test.use({ viewport: { width: 360, height: 780 } });
    test('has no sideways scroll with the preview showing', async ({ page }) => {
      await page.goto('/');
      await page.locator('textarea#note').fill(sample);
      await pageCount(page);
      await openPreview(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        360,
      );
    });
  });
});
