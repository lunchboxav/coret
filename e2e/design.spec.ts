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

const LOOKS = [
  { key: 'kertas', background: [251, 250, 247] },
  { key: 'gelap', background: [25, 26, 23] },
  { key: 'hijau', background: [15, 92, 58] },
] as const;
type LookKey = (typeof LOOKS)[number]['key'];

const lookButton = (page: Page, key: LookKey, strings: Record<string, string> = id) =>
  page.getByRole('button', { name: strings[`look.${key}`], exact: true });

/** The background colour at the top-left corner of each preview page. */
const backgrounds = (page: Page) =>
  canvases(page).evaluateAll((cs) =>
    cs.map((c) => {
      const d = (c as HTMLCanvasElement).getContext('2d')!.getImageData(2, 2, 1, 1).data;
      return [d[0], d[1], d[2]];
    }),
  );

const labels = (page: Page) =>
  canvases(page).evaluateAll((cs) => cs.map((c) => c.getAttribute('aria-label') ?? ''));

const storedLook = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('coret:settings') ?? '{}').look);

/** Picks a look and waits until every preview page and its export show it. */
async function pickLook(page: Page, key: LookKey, strings: Record<string, string> = id) {
  await lookButton(page, key, strings).click();
  const bg = LOOKS.find((l) => l.key === key)!.background;
  await expect
    .poll(async () => {
      const looks = await canvases(page).evaluateAll((cs) =>
        cs.map((c) => (c as HTMLElement).dataset.look),
      );
      return looks.length > 0 && looks.every((l) => l === key);
    })
    .toBe(true);
  await expect
    .poll(async () => (await backgrounds(page)).every((b) => b.join() === bg.join()))
    .toBe(true);
  await ready(page);
}

test.describe('looks', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('offers the three looks in the UI language, with Kertas selected on a first visit', async ({
    page,
  }) => {
    const group = page.getByRole('group', { name: id['look.label'] });
    await expect(group.getByRole('button')).toHaveText([
      id['look.kertas'],
      id['look.gelap'],
      id['look.hijau'],
    ]);
    await expect(lookButton(page, 'kertas')).toHaveAttribute('aria-pressed', 'true');
    await fill(page, 'Halo');
    expect(await backgrounds(page)).toEqual([[251, 250, 247]]);

    await page.getByRole('button', { name: id['lang.en.name'] }).click();
    const enGroup = page.getByRole('group', { name: en['look.label'] });
    await expect(enGroup.getByRole('button')).toHaveText([
      en['look.kertas'],
      en['look.gelap'],
      en['look.hijau'],
    ]);
  });

  for (const look of LOOKS) {
    test(`${look.key}: every page changes at once and the exports match, at every size`, async ({
      page,
    }) => {
      // Three sizes, each drawn and exported twice: 20-29 s on a busy machine, so allow 90 s.
      test.slow();
      await fillWithPages(page, 3);
      for (const size of SIZES) {
        await page.getByRole('button', { name: id[size] }).click();
        await ready(page);
        const before = await labels(page);
        const countBefore = before.length;
        const sizesBefore = await fontSizes(page);
        expect(countBefore).toBeGreaterThan(1);
        await pickLook(page, look.key);
        // Changing the look keeps the page count and every page break.
        expect(await labels(page)).toEqual(before);
        expect(await backgrounds(page)).toEqual(
          Array.from({ length: countBefore }, () => [...look.background]),
        );
        expect(await fontSizes(page)).toEqual(sizesBefore);
        expect(await exportsMatchPreview(page)).toEqual(
          Array.from({ length: countBefore }, () => true),
        );
        await pickLook(page, 'kertas');
      }
    });
  }

  test('the chosen look survives a reload and clearing the draft', async ({ page }) => {
    await fill(page, 'Halo');
    await pickLook(page, 'gelap');
    expect(await storedLook(page)).toBe('gelap');
    await page.reload();
    await expect(lookButton(page, 'gelap')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(async () => (await backgrounds(page))[0]?.join()).toBe('25,26,23');

    await page.getByRole('button', { name: id['note.clear'] }).click();
    await expect(lookButton(page, 'gelap')).toHaveAttribute('aria-pressed', 'true');
    expect(await storedLook(page)).toBe('gelap');
    await page.reload();
    await expect(lookButton(page, 'gelap')).toHaveAttribute('aria-pressed', 'true');
  });

  test('an unknown saved look falls back to Kertas', async ({ page }) => {
    await page.evaluate(() =>
      localStorage.setItem('coret:settings', JSON.stringify({ v: 1, look: 'merah' })),
    );
    await page.reload();
    await expect(lookButton(page, 'kertas')).toHaveAttribute('aria-pressed', 'true');
  });

  test('the look changes only the preview and images, not the app screen', async ({ page }) => {
    const appColours = () =>
      page.evaluate(() => ({
        body: getComputedStyle(document.body).backgroundColor,
        note: getComputedStyle(document.querySelector('textarea#note')!).backgroundColor,
        button: getComputedStyle(document.querySelector('.size-option')!).backgroundColor,
      }));
    await fill(page, 'Halo');
    const before = await appColours();
    await pickLook(page, 'hijau');
    expect(await appColours()).toEqual(before);
  });
});

test.describe('preview layout', () => {
  const box = async (page: Page, selector: string) => (await page.locator(selector).boundingBox())!;

  async function reachable(page: Page) {
    const width = page.viewportSize()!.width;
    for (const control of [
      page.getByRole('group', { name: id['size.label'] }).getByRole('button').first(),
      lookButton(page, 'hijau'),
      nameField(page),
      page.locator('.share-bar button').first(),
      page.locator('.copy-alt-button').first(),
    ]) {
      await expect(control).toBeVisible();
      const b = (await control.boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(width);
    }
    // The copy button sits inside its page's block.
    const inPage = await page
      .locator('.preview-pages > li')
      .first()
      .locator('.copy-alt-button')
      .count();
    expect(inPage).toBe(1);
  }

  const noSidewaysScroll = (page: Page) =>
    page.evaluate(
      () =>
        document.documentElement.scrollWidth <= document.documentElement.clientWidth &&
        document.body.scrollWidth <= document.documentElement.clientWidth,
    );

  test('at 1280 px the preview sits beside the text field', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await fillWithPages(page, 3);
    const noteBox = await box(page, 'textarea#note');
    const previewBox = await box(page, 'section.preview');
    expect(previewBox.x).toBeGreaterThanOrEqual(noteBox.x + noteBox.width);
    expect(previewBox.y).toBeLessThan(noteBox.y + noteBox.height);
    expect(previewBox.x + previewBox.width).toBeLessThanOrEqual(1280);
    expect(await noSidewaysScroll(page)).toBe(true);
    await reachable(page);
  });

  test('at 360 px the preview sits directly under the text field', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    await fillWithPages(page, 3);
    const noteBox = await box(page, 'textarea#note');
    const previewBox = await box(page, 'section.preview');
    expect(previewBox.y).toBeGreaterThanOrEqual(noteBox.y + noteBox.height);
    expect(Math.abs(previewBox.x - noteBox.x)).toBeLessThanOrEqual(1);
    expect(await noSidewaysScroll(page)).toBe(true);
    await reachable(page);
  });
});

test.describe('control row spacing', () => {
  const box = async (page: Page, selector: string) => (await page.locator(selector).boundingBox())!;

  // Gaps between the bottom of one row and the top of the next, in DOM order.
  async function gaps(page: Page, selectors: string[]) {
    const boxes: { y: number; height: number }[] = [];
    for (const s of selectors) boxes.push(await box(page, s));
    return boxes.slice(1).map((b, i) => b.y - (boxes[i].y + boxes[i].height));
  }

  const mobileRows = ['.note-actions', '.size-picker', '.look-picker', '.name-field', '.preview'];

  for (const width of [360, 959]) {
    test(`at ${width} px the control rows have 12 px between them`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await fillWithPages(page, 3);
      await expect(page.locator('.share-bar button').first()).toBeVisible();
      const measured = await gaps(page, mobileRows);
      expect(measured).toHaveLength(4);
      for (const g of measured) expect(Math.abs(g - 12)).toBeLessThanOrEqual(1);
      // The privacy note under the preview gets the same gap.
      const [privacyGap] = await gaps(page, ['.preview', '.privacy']);
      expect(Math.abs(privacyGap - 12)).toBeLessThanOrEqual(1);
      if (width === 360) {
        const noSideways = await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= document.documentElement.clientWidth &&
            document.body.scrollWidth <= document.documentElement.clientWidth,
        );
        expect(noSideways).toBe(true);
      }
    });
  }

  for (const width of [960, 1280]) {
    test(`at ${width} px the two-column layout keeps its 12 px gaps`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await fillWithPages(page, 3);
      const noteBox = await box(page, 'textarea#note');
      const previewBox = await box(page, 'section.preview');
      expect(previewBox.x).toBeGreaterThanOrEqual(noteBox.x + noteBox.width);
      const measured = await gaps(page, [
        '.note-actions',
        '.size-picker',
        '.look-picker',
        '.name-field',
      ]);
      expect(measured).toHaveLength(3);
      for (const g of measured) expect(Math.abs(g - 12)).toBeLessThanOrEqual(1);
      expect(await page.locator('#app').evaluate((el) => getComputedStyle(el).display)).toBe(
        'contents',
      );
    });
  }
});
