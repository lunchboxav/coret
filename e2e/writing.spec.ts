import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import id from '../src/i18n/id.json' with { type: 'json' };
import { openPreview } from './helpers';

const sample = readFileSync(
  fileURLToPath(new URL('../.factory/fixtures/sample-600-id.txt', import.meta.url)),
  'utf8',
);

const ACCOUNT_WORDS =
  /\b(log ?in|login|sign ?up|sign ?in|register|daftar akun|masuk akun|akun|account|password|kata sandi)\b/i;

test.describe('writing screen', () => {
  test('shows a note field and no login, sign-up or account prompt', async ({ page }) => {
    await page.goto('/');
    const note = page.locator('textarea#note');
    await expect(note).toBeVisible();
    await expect(note).toBeEditable();

    await note.fill('Halo, Coret!');
    await expect(note).toHaveValue('Halo, Coret!');

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(ACCOUNT_WORDS);
    await expect(page.locator('input[type="password"], form')).toHaveCount(0);
  });

  test('shows UI text in Bahasa Indonesia on a first visit', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'id');
    await expect(page.locator('textarea#note')).toHaveAttribute(
      'placeholder',
      id['note.placeholder'],
    );
    // M1-T15 removed the visible title and tagline; the tagline stays as the meta description.
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      id['app.tagline'],
    );
    await expect(page.locator('label[for="note"]')).toHaveText(id['note.label']);
    // The privacy line moved to the preview view, which opens once there's text.
    await page.locator('textarea#note').fill('Halo');
    await openPreview(page);
    await expect(page.getByText(id['app.privacy'])).toBeVisible();
  });

  test('keeps all of a pasted sample, blank lines included', async ({ page }) => {
    await page.goto('/');
    const note = page.locator('textarea#note');
    await note.focus();
    await page.evaluate((text) => {
      const field = document.getElementById('note') as HTMLTextAreaElement;
      const data = new DataTransfer();
      data.setData('text/plain', text);
      const event = new ClipboardEvent('paste', {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      });
      if (field.dispatchEvent(event)) {
        // No handler took the paste; insert it the way the browser would.
        field.setRangeText(text, field.selectionStart, field.selectionEnd, 'end');
        field.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }, sample);
    const value = await note.inputValue();
    expect(value).toBe(sample.replace(/\r\n/g, '\n'));
    expect(value).toMatch(/\n\s*\n/);
  });

  test.describe('at 360 px wide', () => {
    test.use({ viewport: { width: 360, height: 780 } });

    test('has no sideways scroll, empty or with the sample pasted', async ({ page }) => {
      await page.goto('/');
      const scrollWidth = () => page.evaluate(() => document.documentElement.scrollWidth);
      expect(await scrollWidth()).toBeLessThanOrEqual(360);

      await page.locator('textarea#note').fill(sample);
      expect(await scrollWidth()).toBeLessThanOrEqual(360);
    });
  });
});
