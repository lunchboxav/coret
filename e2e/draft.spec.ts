import { expect, test, type Page } from '@playwright/test';
import id from '../src/i18n/id.json' with { type: 'json' };
import { openMenu } from './helpers';

const TEXT = 'Catatan pertama.\n\nBaris ketiga tetap ada 👨‍👩‍👧‍👦';

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

async function waitForSave(page: Page) {
  await expect.poll(() => page.evaluate(() => localStorage.getItem('coret:draft'))).not.toBeNull();
}

test.describe('draft on the device', () => {
  test('keeps the text after closing the tab and opening the site again', async ({ context }) => {
    const first = await context.newPage();
    await first.goto('/');
    await first.locator('textarea#note').fill(TEXT);
    await waitForSave(first);
    await first.close();

    const second = await context.newPage();
    await second.goto('/');
    await expect(second.locator('textarea#note')).toHaveValue(TEXT);
  });

  test('saves when the page is hidden, before the typing pause ends', async ({ page }) => {
    await page.goto('/');
    await page.locator('textarea#note').fill(TEXT);
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    const saved = await page.evaluate(() => localStorage.getItem('coret:draft'));
    expect(JSON.parse(saved!).text).toBe(TEXT);
  });

  test('clear empties the field and it stays empty after a reload', async ({ page }) => {
    await page.goto('/');
    const note = page.locator('textarea#note');
    await note.fill(TEXT);
    await waitForSave(page);

    await openMenu(page);
    await page.getByRole('button', { name: id['note.clear'] }).click();
    await expect(note).toHaveValue('');
    await page.reload();
    await expect(note).toHaveValue('');
    expect(await page.evaluate(() => localStorage.getItem('coret:draft'))).toBeNull();
  });

  test('opens empty with no error when nothing is saved', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/');
    await expect(page.locator('textarea#note')).toHaveValue('');
    await page.reload();
    await expect(page.locator('textarea#note')).toHaveValue('');
    expect(errors).toEqual([]);
  });

  for (const [name, raw] of [
    ['unreadable', '{not json'],
    ['from an unknown version', JSON.stringify({ v: 2, text: 'lama', updatedAt: 1 })],
  ]) {
    test(`opens empty with no error when the saved draft is ${name}`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.addInitScript((value) => localStorage.setItem('coret:draft', value), raw);
      await page.goto('/');
      await expect(page.locator('textarea#note')).toHaveValue('');
      // The app has started. (Before M1-T15 this checked the privacy line, which now
      // sits in the preview view, and that view can't open with an empty note.)
      await expect(page.locator('.preview-button')).toBeVisible();
      await expect(page.locator('.privacy')).toHaveText(id['app.privacy']);
      expect(errors).toEqual([]);
    });
  }

  test('typing still works when the draft cannot be saved', async ({ page }) => {
    const errors = watchErrors(page);
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('blocked', 'QuotaExceededError');
      };
    });
    await page.goto('/');
    const note = page.locator('textarea#note');
    await note.fill(TEXT);
    await page.waitForTimeout(500);
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await expect(note).toHaveValue(TEXT);
    await openMenu(page);
    await page.getByRole('button', { name: id['note.clear'] }).click();
    await expect(note).toHaveValue('');
    expect(errors).toEqual([]);
  });

  test('storage holds only the draft and the settings', async ({ page }) => {
    await page.goto('/');
    await page.locator('textarea#note').fill(TEXT);
    await waitForSave(page);
    await openMenu(page);
    await page.getByRole('button', { name: id['lang.en.name'] }).click();
    await page.reload();
    const keys = await page.evaluate(() => Object.keys(localStorage).sort());
    expect(keys).toEqual(['coret:draft', 'coret:settings']);
    expect(await page.evaluate(() => Object.keys(sessionStorage))).toEqual([]);
  });
});
