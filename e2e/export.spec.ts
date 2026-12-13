import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import en from '../src/i18n/en.json' with { type: 'json' };
import id from '../src/i18n/id.json' with { type: 'json' };
import { backToWriting, openMenu, openPreview } from './helpers';

// These tests read the exported images back with fetch(blob:), which the page's
// connect-src 'none' blocks. They serve the page without its policy meta tag
// (WebKit ignores bypassCSP for meta tags). privacy.spec.ts tests the policy.
test.beforeEach(async ({ page }) => {
  await page.route(
    (url) => url.pathname === '/',
    async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        /<meta http-equiv="Content-Security-Policy"[^>]*>/,
        '',
      );
      await route.fulfill({ response, body });
    },
  );
});

const fixture = (name: string) =>
  readFileSync(fileURLToPath(new URL(`../.factory/fixtures/${name}`, import.meta.url)), 'utf8');
const sample = fixture('sample-600-id.txt');
const emojiList = fixture('emoji-list.txt');

const SIZES = [
  { key: 'size.4:5.name', width: 1080, height: 1350 },
  { key: 'size.1:1.name', width: 1080, height: 1080 },
  { key: 'size.9:16.name', width: 1080, height: 1920 },
] as const;

const preview = (page: Page) => page.locator('section.preview');

async function waitForExport(page: Page) {
  await expect(preview(page)).toHaveAttribute('data-export', 'ready', { timeout: 20_000 });
}

/**
 * For every page: decodes the exported PNG, and compares it pixel for pixel with the
 * preview canvas of the same page. Returns one result per page.
 */
function compareAll(page: Page) {
  return page.evaluate(async () => {
    const items = [...document.querySelectorAll<HTMLLIElement>('.preview-pages > li')];
    return Promise.all(
      items.map(async (li) => {
        const url = li.dataset.exportUrl;
        const shown = li.querySelector('canvas')!;
        if (!url) return { missing: true, width: 0, height: 0, differing: -1 };
        const bitmap = await createImageBitmap(await (await fetch(url)).blob());
        const scratch = document.createElement('canvas');
        scratch.width = bitmap.width;
        scratch.height = bitmap.height;
        const sctx = scratch.getContext('2d')!;
        sctx.drawImage(bitmap, 0, 0);
        const a = sctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
        const b = shown.getContext('2d')!.getImageData(0, 0, shown.width, shown.height).data;
        let differing = 0;
        if (a.length !== b.length) differing = -1;
        else
          for (let i = 0; i < a.length; i += 4) {
            if (
              a[i] !== b[i] ||
              a[i + 1] !== b[i + 1] ||
              a[i + 2] !== b[i + 2] ||
              a[i + 3] !== b[i + 3]
            )
              differing++;
          }
        scratch.width = 0;
        return { missing: false, width: bitmap.width, height: bitmap.height, differing };
      }),
    );
  });
}

for (const [name, text] of [
  ['the sample', sample],
  ['the emoji list', emojiList],
] as const) {
  for (const size of SIZES) {
    test(`exports ${name} at ${size.width}×${size.height}, matching the preview pixel for pixel`, async ({
      page,
    }) => {
      await page.goto('/');
      // The size picker is in the preview view (M1-T15), which opens once there's text.
      // Pick the size on a one-character note first, so the long text is laid out and
      // exported only once, at this size, as before T15.
      await page.locator('textarea#note').fill('.');
      await openPreview(page);
      await page.getByRole('button', { name: id[size.key] }).click();
      await backToWriting(page);
      await page.locator('textarea#note').fill(text);
      // Wait for the pages to show this text, not the placeholder (L-2026-12-10-01).
      await expect
        .poll(async () =>
          (
            await page
              .locator('canvas.page-canvas')
              .evaluateAll((cs) => cs.map((c) => c.getAttribute('aria-label') ?? ''))
          )
            .join('')
            .replace(/\s+/g, ''),
        )
        .toBe(text.replace(/\s+/g, ''));
      await openPreview(page);
      await expect
        .poll(async () => page.locator('canvas.page-canvas').first().getAttribute('height'))
        .toBe(String(size.height));
      await waitForExport(page);

      const pageCount = Number(await preview(page).getAttribute('data-page-count'));
      const results = await compareAll(page);
      expect(results).toHaveLength(pageCount);
      for (const r of results) {
        expect(r).toEqual({ missing: false, width: size.width, height: size.height, differing: 0 });
      }
    });
  }
}

test('when making an image fails, shows an error in the current language, keeps the text, and retrying works', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __failToBlob: number };
    w.__failToBlob = 0;
    const original = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (cb, ...rest) {
      if (w.__failToBlob > 0) {
        w.__failToBlob--;
        setTimeout(() => cb(null));
        return;
      }
      return original.call(this, cb, ...rest);
    };
  });
  await page.goto('/');
  await openMenu(page);
  await page.getByRole('button', { name: id['lang.en.name'] }).click();
  await page.evaluate(() => {
    (window as unknown as { __failToBlob: number }).__failToBlob = 1;
  });
  await page.locator('textarea#note').fill(sample);
  await openPreview(page);

  const alert = page.getByRole('alert');
  await expect(alert).toContainText(en['export.error']);
  await expect(preview(page)).toHaveAttribute('data-export', 'error');
  expect(await page.locator('textarea#note').inputValue()).toBe(sample);
  const pageCount = await preview(page).getAttribute('data-page-count');
  expect(Number(pageCount)).toBeGreaterThan(1);

  await alert.getByRole('button', { name: en['export.retry'] }).click();
  await waitForExport(page);
  await expect(alert).toHaveCount(0);
  expect(await page.locator('textarea#note').inputValue()).toBe(sample);
  await expect(preview(page)).toHaveAttribute('data-page-count', pageCount!);
  const results = await compareAll(page);
  expect(results.every((r) => !r.missing && r.differing === 0)).toBe(true);
});

test('shows the error in Bahasa Indonesia by default', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.toBlob = function (cb) {
      setTimeout(() => cb(null));
    };
  });
  await page.goto('/');
  await page.locator('textarea#note').fill('Halo dunia.');
  await openPreview(page);
  await expect(page.getByRole('alert')).toContainText(id['export.error']);
  await expect(page.getByRole('button', { name: id['export.retry'] })).toBeVisible();
});
