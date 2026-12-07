import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import id from '../src/i18n/id.json' with { type: 'json' };

const sample = readFileSync(
  fileURLToPath(new URL('../.factory/fixtures/sample-600-id.txt', import.meta.url)),
  'utf8',
);

const squash = (s: string) => s.replace(/\s+/g, ' ').trim();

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
    const canvases = page.locator('canvas.page-canvas');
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
    await expect(page.locator('.preview-empty')).toBeVisible();
  });

  test('starts at 4:5, changes shape and page count with the size, and keeps it after a reload', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(sizeButton(page, 'size.4:5.name')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('textarea#note').fill(sample);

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
    await expect(sizeButton(page, 'size.9:16.name')).toHaveAttribute('aria-pressed', 'true');
    await expect(sizeButton(page, 'size.4:5.name')).toHaveAttribute('aria-pressed', 'false');
  });

  test('draws ink near the bottom-right corner (the mark) and nowhere in the rest of the band', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('textarea#note').fill(sample);
    await pageCount(page);
    const ink = await page
      .locator('canvas.page-canvas')
      .first()
      .evaluate((el) => {
        const canvas = el as HTMLCanvasElement;
        const ctx = canvas.getContext('2d')!;
        const band = ctx.getImageData(0, canvas.height - 112, canvas.width, 112).data;
        const bg = [band[0], band[1], band[2]];
        let markLeft = canvas.width;
        let inkOutsideMark = false;
        for (let i = 0; i < band.length; i += 4) {
          const differs = Math.abs(band[i] - bg[0]) + Math.abs(band[i + 1] - bg[1]) > 30;
          if (!differs) continue;
          const x = (i / 4) % canvas.width;
          markLeft = Math.min(markLeft, x);
          if (x < canvas.width / 2) inkOutsideMark = true;
        }
        return { markLeft, inkOutsideMark };
      });
    expect(ink.markLeft).toBeLessThan(1080);
    expect(ink.markLeft).toBeGreaterThan(540);
    expect(ink.inkOutsideMark).toBe(false);
  });

  test.describe('at 360 px wide', () => {
    test.use({ viewport: { width: 360, height: 780 } });
    test('has no sideways scroll with the preview showing', async ({ page }) => {
      await page.goto('/');
      await page.locator('textarea#note').fill(sample);
      await pageCount(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        360,
      );
    });
  });
});
