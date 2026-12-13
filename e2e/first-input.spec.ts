import { expect, test } from '@playwright/test';
import id from '../src/i18n/id.json' with { type: 'json' };
import { openPreview } from './helpers';

// R24: the field takes typing before the app's script has loaded, on a slow
// phone, and the app keeps that text once it starts. Chromium only, because
// CPU throttling needs the Chrome DevTools Protocol.
test.skip(({ browserName }) => browserName !== 'chromium', 'CPU throttling needs CDP (Chromium)');

const TYPED = 'Ditulis sebelum skrip selesai dimuat.';
const HOLD_MS = 3_000;

test('typing before the script loads, under 4× CPU throttling, is kept once it loads', async ({
  page,
}) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  // Hold back the app's JS bundle until we've typed.
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  let held = false;
  await page.route(/\/assets\/index-[^/]+\.js$/, async (route) => {
    held = true;
    await Promise.race([released, new Promise((r) => setTimeout(r, HOLD_MS))]);
    await route.continue();
  });

  const start = Date.now();
  await page.goto('/', { waitUntil: 'commit' });
  const note = page.locator('textarea#note');
  await expect(note).toBeEditable();
  await note.click();
  await page.keyboard.type(TYPED);

  // The text went in while the script was still held back: React has not mounted.
  expect(held).toBe(true);
  expect(Date.now() - start).toBeLessThan(HOLD_MS);
  expect(await page.locator('#app').evaluate((el) => el.childElementCount)).toBe(0);
  await expect(note).toHaveValue(TYPED);

  release();

  // The app starts, keeps the text, shows it in the preview and saves it as the draft.
  // The size picker lives in the preview view since M1-T15.
  await expect(page.locator('.preview-button')).toBeVisible({ timeout: 15_000 });
  await openPreview(page);
  await expect(page.getByRole('group', { name: id['size.label'] })).toBeVisible({
    timeout: 15_000,
  });
  await expect(note).toHaveValue(TYPED);
  await expect(page.locator('canvas.page-canvas').first()).toHaveAttribute(
    'aria-label',
    new RegExp(TYPED.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
    { timeout: 15_000 },
  );
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const raw = localStorage.getItem('coret:draft');
          return raw ? (JSON.parse(raw) as { text: string }).text : null;
        }),
      { timeout: 10_000 },
    )
    .toBe(TYPED);
});
