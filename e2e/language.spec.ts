import { expect, test, type Page } from '@playwright/test';
import en from '../src/i18n/en.json' with { type: 'json' };
import id from '../src/i18n/id.json' with { type: 'json' };
import { openMenu } from './helpers';

const TEXT = 'Catatan pertama.\n\nBaris kedua tetap ada.';

async function expectStrings(page: Page, strings: typeof id, lang: 'id' | 'en') {
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  await expect(page.locator('textarea#note')).toHaveAttribute(
    'placeholder',
    strings['note.placeholder'],
  );
  await expect(page.locator('label[for="note"]')).toHaveText(strings['note.label']);
  await expect(page.locator('.privacy')).toHaveText(strings['app.privacy']);
  // The toggle lives in the menu (M1-T15, W2); open it to see it, then close it again.
  await openMenu(page);
  await expect(page.getByRole('group', { name: strings['lang.label'] })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu-panel')).toHaveCount(0);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    strings['app.tagline'],
  );
}

test.describe('language toggle', () => {
  test('switches every UI string without reloading or losing typed text', async ({ page }) => {
    await page.goto('/');
    await expectStrings(page, id, 'id');

    const note = page.locator('textarea#note');
    await note.fill(TEXT);
    let loads = 0;
    page.on('load', () => loads++);

    await openMenu(page);
    await page.getByRole('button', { name: id['lang.en.name'] }).click();
    await expectStrings(page, en, 'en');
    await openMenu(page);
    await expect(page.getByRole('button', { name: en['lang.en.name'] })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(note).toHaveValue(TEXT);

    await openMenu(page);
    await page.getByRole('button', { name: en['lang.id.name'] }).click();
    await expectStrings(page, id, 'id');
    await expect(note).toHaveValue(TEXT);
    expect(loads).toBe(0);
  });

  test('keeps English after a reload', async ({ page }) => {
    await page.goto('/');
    await openMenu(page);
    await page.getByRole('button', { name: id['lang.en.name'] }).click();
    await expectStrings(page, en, 'en');
    await page.reload();
    await expectStrings(page, en, 'en');
  });

  for (const [label, saved] of [
    ['unreadable', '{not json'],
    ['unknown value', JSON.stringify({ v: 1, size: '4:5', lang: 'fr' })],
    ['unknown version', JSON.stringify({ v: 2, size: '4:5', lang: 'en' })],
  ] as const) {
    test(`opens in Bahasa Indonesia with no error when the setting is ${label}`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      await page.addInitScript((value) => {
        localStorage.setItem('coret:settings', value);
      }, saved);
      await page.goto('/');
      await expectStrings(page, id, 'id');
      expect(errors).toEqual([]);
    });
  }

  test('opens in Bahasa Indonesia with no error when nothing is saved', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    expect(await page.evaluate(() => localStorage.getItem('coret:settings'))).toBeNull();
    await expectStrings(page, id, 'id');
    expect(errors).toEqual([]);
  });
});
