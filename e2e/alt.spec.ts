import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import en from '../src/i18n/en.json' with { type: 'json' };
import id from '../src/i18n/id.json' with { type: 'json' };
import { backToWriting, openMenu, openPreview } from './helpers';

const sample = readFileSync(
  fileURLToPath(new URL('../.factory/fixtures/sample-600-id.txt', import.meta.url)),
  'utf8',
);

type ClipboardMode = 'record' | 'reject' | 'missing';

/** Replaces the clipboard before the app loads, recording writes in window.__copied. */
async function stubClipboard(page: Page, mode: ClipboardMode) {
  await page.addInitScript((m: ClipboardMode) => {
    const w = window as unknown as { __copied: string[] };
    w.__copied = [];
    const clipboard =
      m === 'missing'
        ? undefined
        : {
            writeText: (text: string) =>
              m === 'reject'
                ? Promise.reject(new DOMException('Blocked', 'NotAllowedError'))
                : (w.__copied.push(text), Promise.resolve()),
          };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => clipboard });
  }, mode);
}

const copied = (page: Page) =>
  page.evaluate(() => (window as unknown as { __copied: string[] }).__copied);

async function typeNote(page: Page, text: string) {
  await backToWriting(page);
  await page.locator('textarea#note').fill(text);
  // The pages and their copy buttons are in the preview view (M1-T15).
  await openPreview(page);
  await expect(page.locator('canvas.page-canvas').first()).toBeVisible();
  await expect
    .poll(
      async () =>
        (await page.locator('canvas.page-canvas').first().getAttribute('aria-label'))?.length,
    )
    .toBeGreaterThan(0);
}

test('each page has a copy button that copies exactly that page’s text', async ({ page }) => {
  await stubClipboard(page, 'record');
  await page.goto('/');
  await typeNote(page, sample);

  const canvases = page.locator('canvas.page-canvas');
  const buttons = page.locator('.copy-alt-button');
  const count = await canvases.count();
  expect(count).toBeGreaterThan(1);
  await expect(buttons).toHaveCount(count);

  for (let i = 0; i < count; i++) {
    await buttons.nth(i).click();
    const label = await canvases.nth(i).getAttribute('aria-label');
    await expect.poll(() => copied(page)).toHaveLength(i + 1);
    expect((await copied(page))[i]).toBe(label);
    // A page this short copies whole, with no notice about cutting.
    await expect(page.locator('.copy-alt-status').nth(i)).toHaveText(id['alt.copied']);
  }
  await expect(page.locator('.copy-alt-cut')).toHaveCount(0);
});

test('a page over 1,000 characters shows a notice and copies at most 1,000, ending at a whole word', async ({
  page,
}) => {
  await stubClipboard(page, 'record');
  await page.goto('/');
  // The size picker is in the preview view, which opens once there's text.
  await typeNote(page, 'ii');
  await page.getByRole('button', { name: id['size.9:16.name'] }).click();
  // Narrow characters fit far more than 1,000 characters on a 9:16 page.
  await typeNote(page, 'ii '.repeat(1200).trim());
  await expect
    .poll(
      async () =>
        (await page.locator('canvas.page-canvas').first().getAttribute('aria-label'))?.length,
    )
    .toBeGreaterThan(1000);

  const pageText =
    (await page.locator('canvas.page-canvas').first().getAttribute('aria-label')) ?? '';
  expect(pageText.length).toBeGreaterThan(1000);

  await page.locator('.copy-alt-button').first().click();
  await expect(page.locator('.copy-alt-cut').first()).toHaveText(id['alt.cut']);
  const [text] = await copied(page);
  expect(text.length).toBeLessThanOrEqual(1000);
  expect(pageText.startsWith(text)).toBe(true);
  expect(text.endsWith('ii')).toBe(true);
  expect(pageText[text.length]).toMatch(/\s/);
});

for (const mode of ['reject', 'missing'] as const) {
  test(`shows an error and changes nothing else when the clipboard is ${mode === 'reject' ? 'blocked' : 'unavailable'}`, async ({
    page,
  }) => {
    await stubClipboard(page, mode);
    await page.goto('/');
    await typeNote(page, sample);
    const before = await page.locator('textarea#note').inputValue();
    const pagesBefore = await page.locator('.preview').getAttribute('data-page-count');

    await page.locator('.copy-alt-button').first().click();
    await expect(page.getByRole('alert')).toHaveText(id['alt.error']);
    expect(await page.locator('textarea#note').inputValue()).toBe(before);
    expect(await page.locator('.preview').getAttribute('data-page-count')).toBe(pagesBefore);
    await expect(page.locator('.copy-alt-button').first()).toBeEnabled();
  });
}

test('the copy button and its messages follow the language', async ({ page }) => {
  await stubClipboard(page, 'record');
  await page.goto('/');
  await typeNote(page, 'Halo dunia.');
  await openMenu(page);
  await page.getByRole('button', { name: id['lang.en.name'] }).click();
  await openPreview(page);
  const button = page.locator('.copy-alt-button').first();
  await expect(button).toHaveText(en['alt.copy']);
  await button.click();
  await expect(page.locator('.copy-alt-status').first()).toHaveText(en['alt.copied']);
});
