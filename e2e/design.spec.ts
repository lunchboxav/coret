import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import en from '../src/i18n/en.json' with { type: 'json' };
import id from '../src/i18n/id.json' with { type: 'json' };

// These tests read exported images back with fetch(blob:), which connect-src 'none'
// blocks, so the page is served without its policy meta tag (see export.spec.ts).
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
  // No share sheet, so download is offered.
  await page.addInitScript(() => {
    for (const key of ['canShare', 'share']) {
      Object.defineProperty(navigator, key, { configurable: true, value: undefined });
    }
    const w = window as unknown as { __copied: string[] };
    w.__copied = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      get: () => ({ writeText: (t: string) => (w.__copied.push(t), Promise.resolve()) }),
    });
  });
});

const sample = readFileSync(
  fileURLToPath(new URL('../.factory/fixtures/sample-600-id.txt', import.meta.url)),
  'utf8',
);
const paragraphs = sample
  .split(/\n\s*\n/)
  .map((p) => p.trim())
  .filter(Boolean);
const textOf = (k: number) =>
  Array.from({ length: k }, (_, i) => `${i + 1}. ${paragraphs[i % paragraphs.length]}`).join(
    '\n\n',
  );

const note = (page: Page) => page.locator('textarea#note');
const preview = (page: Page) => page.locator('section.preview');
const canvases = (page: Page) => page.locator('canvas.page-canvas');
const nameField = (page: Page) => page.locator('input#name');

async function ready(page: Page) {
  await expect(preview(page)).toHaveAttribute('data-export', 'ready', { timeout: 30_000 });
}

const compact = (s: string) => s.replace(/\s+/g, '');

/** The preview follows the note after a short delay, so wait until the drawn pages are this text. */
async function fill(page: Page, text: string) {
  await note(page).fill(text);
  if (text.trim() === '') {
    await expect(preview(page)).toHaveAttribute('data-page-count', '0');
    return;
  }
  await expect
    .poll(async () =>
      compact(
        (
          await canvases(page).evaluateAll((cs) =>
            cs.map((c) => c.getAttribute('aria-label') ?? ''),
          )
        ).join(''),
      ),
    )
    .toBe(compact(text));
  await expect(canvases(page).first()).toBeVisible();
  await ready(page);
}

async function fillWithPages(page: Page, pages: number): Promise<void> {
  let lo = 1;
  let hi = 1;
  const count = async (k: number) => {
    await fill(page, textOf(k));
    return Number(await preview(page).getAttribute('data-page-count'));
  };
  while ((await count(hi)) < pages) {
    lo = hi;
    hi *= 2;
  }
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if ((await count(mid)) < pages) lo = mid + 1;
    else hi = mid;
  }
  expect(await count(lo)).toBe(pages);
}

const fontSizes = (page: Page) =>
  canvases(page).evaluateAll((cs) => cs.map((c) => Number((c as HTMLElement).dataset.fontSize)));
const pageNumbers = (page: Page) =>
  canvases(page).evaluateAll((cs) => cs.map((c) => (c as HTMLElement).dataset.pageNumber ?? null));

const SIZES = ['size.4:5.name', 'size.1:1.name', 'size.9:16.name'] as const;

/** Ink bounds of the note text (above the footer band) on a canvas, in canvas pixels. */
function textBounds(page: Page, index: number) {
  return canvases(page)
    .nth(index)
    .evaluate((c: HTMLCanvasElement) => {
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height - 112).data;
      let left = c.width;
      let right = -1;
      let top = c.height;
      let bottom = -1;
      for (let y = 0; y < c.height - 112; y++) {
        for (let x = 0; x < c.width; x++) {
          const i = (y * c.width + x) * 4;
          // Dark text pixels; the background is near white.
          if (d[i] < 120 && d[i + 1] < 120 && d[i + 2] < 120) {
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
          }
        }
      }
      return { left, right, top, bottom, width: c.width };
    });
}

/** For every page: the exported PNG matches the preview canvas pixel for pixel. */
function exportsMatchPreview(page: Page) {
  return page.evaluate(async () => {
    const items = [...document.querySelectorAll<HTMLLIElement>('.preview-pages > li')];
    return Promise.all(
      items.map(async (li) => {
        const url = li.dataset.exportUrl!;
        const shown = li.querySelector('canvas')!;
        const bitmap = await createImageBitmap(await (await fetch(url)).blob());
        const scratch = document.createElement('canvas');
        scratch.width = bitmap.width;
        scratch.height = bitmap.height;
        const sctx = scratch.getContext('2d')!;
        sctx.drawImage(bitmap, 0, 0);
        const a = sctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
        const b = shown.getContext('2d')!.getImageData(0, 0, shown.width, shown.height).data;
        if (a.length !== b.length) return false;
        for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
        return true;
      }),
    );
  });
}

/**
 * Ink columns in the footer band of one preview page: the leftmost and rightmost ink,
 * and the widest empty stretch between two ink columns (the gap between the page
 * number on the left and the name and mark on the right).
 */
function footerBand(page: Page, index: number) {
  return canvases(page)
    .nth(index)
    .evaluate((c: HTMLCanvasElement) => {
      const top = c.height - 112;
      const d = c.getContext('2d')!.getImageData(0, top, c.width, 112).data;
      const bg = [d[0], d[1], d[2]];
      const inked: boolean[] = [];
      for (let x = 0; x < c.width; x++) {
        let ink = false;
        for (let y = 0; y < 112 && !ink; y++) {
          const i = (y * c.width + x) * 4;
          if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) > 30) ink = true;
        }
        inked.push(ink);
      }
      const left = inked.indexOf(true);
      const right = inked.lastIndexOf(true);
      let widestGap = 0;
      let run = 0;
      for (let x = left; x >= 0 && x <= right; x++) {
        run = inked[x] ? 0 : run + 1;
        widestGap = Math.max(widestGap, run);
      }
      return { left, right, widestGap, width: c.width };
    });
}

test.describe('auto-fit type', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  for (const size of SIZES) {
    test(`"Halo" at ${size} is larger than the sample's text and stays inside the margins`, async ({
      page,
    }) => {
      await page.getByRole('button', { name: id[size] }).click();
      await fill(page, sample);
      const [sampleSize] = await fontSizes(page);
      expect(sampleSize).toBe(44);

      await fill(page, 'Halo');
      const [haloSize] = await fontSizes(page);
      expect(haloSize).toBeGreaterThan(sampleSize);
      const b = await textBounds(page, 0);
      expect(b.right).toBeGreaterThan(0);
      expect(b.left).toBeGreaterThanOrEqual(95); // 1 px of glyph side bearing / antialiasing
      expect(b.right).toBeLessThanOrEqual(b.width - 96);
      expect((await exportsMatchPreview(page)).every(Boolean)).toBe(true);
    });

    test(`a long URL at ${size} wraps inside the page at the largest size`, async ({ page }) => {
      await page.getByRole('button', { name: id[size] }).click();
      await fill(page, 'https://contoh.id/' + 'bagian-yang-panjang/'.repeat(4));
      await expect(preview(page)).toHaveAttribute('data-page-count', '1');
      const b = await textBounds(page, 0);
      expect(b.left).toBeGreaterThanOrEqual(95); // 1 px of glyph side bearing / antialiasing
      expect(b.right).toBeLessThanOrEqual(b.width - 96);
    });
  }

  test('typing more shrinks the text step by step, then splits into pages, and deleting reverses it', async ({
    page,
  }) => {
    const words = sample.split(/\s+/);
    const seen: number[] = [];
    let split = false;
    for (let n = 1; n <= 120 && !split; n += 2) {
      await fill(page, words.slice(0, n).join(' '));
      const pages = Number(await preview(page).getAttribute('data-page-count'));
      const sizes = await fontSizes(page);
      expect(new Set(sizes).size).toBe(1);
      if (pages > 1) {
        split = true;
        expect(sizes[0]).toBe(44);
      } else {
        if (seen.length) expect(sizes[0]).toBeLessThanOrEqual(seen[seen.length - 1]);
        seen.push(sizes[0]);
      }
    }
    expect(split).toBe(true);
    expect(seen[0]).toBeGreaterThan(44);
    expect(new Set(seen).size).toBeGreaterThan(2);

    await fill(page, 'Halo');
    expect((await fontSizes(page))[0]).toBe(seen[0]);
  });

  test('every page of a multi-page note uses the same size', async ({ page }) => {
    await fillWithPages(page, 3);
    expect(await fontSizes(page)).toEqual([44, 44, 44]);
  });

  test('emptying the field shows no pages and the empty hint', async ({ page }) => {
    await fill(page, 'Halo');
    await fill(page, '');
    await expect(page.locator('.preview-empty')).toHaveText(id['preview.empty']);
  });
});

test.describe('footer: page numbers and name', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('a three-page note shows 1/3, 2/3 and 3/3, in the preview and the exported images', async ({
    page,
  }) => {
    await fillWithPages(page, 3);
    expect(await pageNumbers(page)).toEqual(['1/3', '2/3', '3/3']);
    const matched = await exportsMatchPreview(page);
    expect(matched).toEqual([true, true, true]);
  });

  test('a one-page note shows no page number', async ({ page }) => {
    await fill(page, 'Halo');
    expect(await pageNumbers(page)).toEqual([null]);
  });

  test('a 25-page note shows 1/25 to 25/25', async ({ page }) => {
    test.slow();
    await fillWithPages(page, 25);
    const numbers = await pageNumbers(page);
    expect(numbers[0]).toBe('1/25');
    expect(numbers[24]).toBe('25/25');
  });

  test('the name shows on every page, survives a reload and a draft clear, and stays out of alt text', async ({
    page,
  }) => {
    await fillWithPages(page, 3);
    const before = await canvases(page).evaluateAll((cs) =>
      cs.map((c) => (c as HTMLCanvasElement).toDataURL()),
    );
    await nameField(page).fill('Didit 🏀');
    await ready(page);
    const after = await canvases(page).evaluateAll((cs) =>
      cs.map((c) => (c as HTMLCanvasElement).toDataURL()),
    );
    for (let i = 0; i < 3; i++) expect(after[i]).not.toBe(before[i]);
    expect((await exportsMatchPreview(page)).every(Boolean)).toBe(true);

    const buttons = page.locator('.copy-alt-button');
    for (let i = 0; i < 3; i++) await buttons.nth(i).click();
    const copied = await page.evaluate(
      () => (window as unknown as { __copied: string[] }).__copied,
    );
    expect(copied).toHaveLength(3);
    for (const text of copied) {
      expect(text).not.toContain('Didit');
      expect(text).not.toMatch(/\d\/\d/);
    }

    await page.reload();
    await expect(nameField(page)).toHaveValue('Didit 🏀');
    await page.getByRole('button', { name: id['note.clear'] }).click();
    await expect(nameField(page)).toHaveValue('Didit 🏀');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('coret:settings')!));
    expect(stored.name).toBe('Didit 🏀');
    const keys = await page.evaluate(() => Object.keys(localStorage));
    expect(keys.every((k) => k === 'coret:draft' || k === 'coret:settings')).toBe(true);
  });

  test('the name is cut at 30 characters when typed or pasted', async ({ page }) => {
    await nameField(page).fill('🏀'.repeat(35));
    await expect(nameField(page)).toHaveValue('🏀'.repeat(30));
    await nameField(page).fill('');
    await nameField(page).pressSequentially('a'.repeat(34));
    await expect(nameField(page)).toHaveValue('a'.repeat(30));
  });

  test('a name of only spaces changes nothing in the footer', async ({ page }) => {
    await fill(page, 'Halo');
    const before = await canvases(page)
      .first()
      .evaluate((c: HTMLCanvasElement) => c.toDataURL());
    await nameField(page).fill('   ');
    await page.waitForTimeout(300);
    expect(
      await canvases(page)
        .first()
        .evaluate((c: HTMLCanvasElement) => c.toDataURL()),
    ).toBe(before);
  });

  // QA failed #39 here: 30 wide emoji at the old 20 px floor covered the page number.
  for (const lang of ['id', 'en'] as const) {
    for (const size of SIZES) {
      test(`a name of 30 × 🏀 on a three-page note stays inside the margins and clear of the page number at ${size} in ${lang}`, async ({
        page,
      }) => {
        if (lang === 'en') await page.getByRole('button', { name: id['lang.en.name'] }).click();
        const labels = lang === 'en' ? en : id;
        await page.getByRole('button', { name: labels[size] }).click();
        await fillWithPages(page, 3);
        await nameField(page).fill('🏀'.repeat(30));
        await expect(nameField(page)).toHaveValue('🏀'.repeat(30));
        await ready(page);

        for (let i = 0; i < 3; i++) {
          const band = await footerBand(page, i);
          expect(band.left).toBeGreaterThanOrEqual(96);
          expect(band.right).toBeLessThanOrEqual(band.width - 96);
        }
        // On the last page, the page number's ink and the name's ink are apart.
        const last = await footerBand(page, 2);
        expect(last.widestGap).toBeGreaterThanOrEqual(20);
        expect((await exportsMatchPreview(page)).every(Boolean)).toBe(true);
      });
    }
  }
});
