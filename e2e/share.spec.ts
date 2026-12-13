import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import id from '../src/i18n/id.json' with { type: 'json' };
import { backToWriting, openPreview } from './helpers';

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

const sample = readFileSync(
  fileURLToPath(new URL('../.factory/fixtures/sample-600-id.txt', import.meta.url)),
  'utf8',
);
const paragraphs = sample
  .split(/\n\s*\n/)
  .map((p) => p.trim())
  .filter(Boolean);

/** k numbered paragraphs of the sample. Numbering makes the end of each text unique. */
const textOf = (k: number) =>
  Array.from({ length: k }, (_, i) => `${i + 1}. ${paragraphs[i % paragraphs.length]}`).join(
    '\n\n',
  );

const note = (page: Page) => page.locator('textarea#note');
const preview = (page: Page) => page.locator('section.preview');
const shareButton = (page: Page) => page.getByRole('button', { name: id['share.share'] });
const downloadButton = (page: Page) => page.getByRole('button', { name: id['share.download'] });

/** Fills the note and waits until the preview has laid out this exact text. */
async function fillAndCount(page: Page, text: string): Promise<number> {
  await backToWriting(page);
  await note(page).fill(text);
  const lastLine = text.slice(text.lastIndexOf('\n') + 1).trim();
  await expect
    .poll(async () => {
      const label = await page.locator('canvas.page-canvas').last().getAttribute('aria-label');
      return label?.endsWith(lastLine) ?? false;
    })
    .toBe(true);
  return Number(await preview(page).getAttribute('data-page-count'));
}

/** Puts a text in the note that lays out into exactly `pages` pages, by repeating paragraphs. */
async function fillWithPages(page: Page, pages: number): Promise<void> {
  let lo = 1;
  let hi = 1;
  while ((await fillAndCount(page, textOf(hi))) < pages) {
    lo = hi;
    hi *= 2;
  }
  // The smallest k whose text has at least `pages` pages.
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if ((await fillAndCount(page, textOf(mid))) < pages) lo = mid + 1;
    else hi = mid;
  }
  expect(await fillAndCount(page, textOf(lo))).toBe(pages);
  await expect(preview(page)).toHaveAttribute('data-export', 'ready', { timeout: 60_000 });
  // Share and download are in the preview view (M1-T15).
  await openPreview(page);
}

/**
 * With no text the preview view can't open (M1-T15): the hidden share action stays
 * disabled, and tapping "Pratinjau & bagikan" asks for some text instead.
 */
async function expectAsksForText(page: Page, action: string) {
  await expect(page.getByRole('button', { name: action, includeHidden: true })).toBeDisabled();
  await expect(page.locator('.preview-button')).toHaveAttribute('aria-disabled', 'true');
  // Playwright waits for aria-disabled buttons to enable; force sends the tap anyway.
  await page.locator('.preview-button').click({ force: true });
  await expect(page.locator('.write-hint')).toHaveText(id['share.empty']);
  await expect(page.locator('.write-hint')).toBeVisible();
  await expect(page.locator('.preview-view')).toBeHidden();
}

/** A share sheet stub that records what it was given, can be told to cancel or fail. */
async function stubShareSheet(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as {
      __shared: File[][];
      __shareFails: 'abort' | 'error' | null;
    };
    w.__shared = [];
    w.__shareFails = null;
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: (data?: ShareData) => !!data?.files?.length,
    });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data: ShareData) => {
        const fails = w.__shareFails;
        w.__shareFails = null;
        if (fails === 'abort') throw new DOMException('Share canceled', 'AbortError');
        if (fails === 'error') throw new DOMException('Not allowed', 'NotAllowedError');
        w.__shared.push([...(data.files ?? [])]);
      },
    });
  });
}

async function stubNoShareSheet(page: Page) {
  await page.addInitScript(() => {
    for (const key of ['canShare', 'share']) {
      Object.defineProperty(navigator, key, { configurable: true, value: undefined });
    }
  });
}

/** For each shared file: its name, and whether its bytes equal that page's exported PNG. */
function sharedFiles(page: Page) {
  return page.evaluate(async () => {
    const w = window as unknown as { __shared: File[][] };
    const urls = [...document.querySelectorAll<HTMLLIElement>('.preview-pages > li')].map(
      (li) => li.dataset.exportUrl ?? '',
    );
    const same = async (file: File, url: string) => {
      if (!url) return false;
      const a = new Uint8Array(await file.arrayBuffer());
      const b = new Uint8Array(await (await fetch(url)).arrayBuffer());
      return a.length === b.length && a.every((v, i) => v === b[i]);
    };
    return Promise.all(
      w.__shared.map((files) =>
        Promise.all(
          files.map(async (file, i) => ({
            name: file.name,
            type: file.type,
            matchesPage: await same(file, urls[i]),
          })),
        ),
      ),
    );
  });
}

const names = (count: number) =>
  Array.from({ length: count }, (_, i) => `coret-${String(i + 1).padStart(2, '0')}.png`);

async function downloadAll(page: Page, count: number): Promise<string[]> {
  const seen: string[] = [];
  page.on('download', (d) => seen.push(d.suggestedFilename()));
  await downloadButton(page).click();
  await expect.poll(() => seen.length, { timeout: 30_000 }).toBe(count);
  return seen;
}

/** Taps download twice quickly, then waits past the last gap: every file arrives once. */
async function doubleTapDownload(page: Page, count: number): Promise<string[]> {
  const seen: string[] = [];
  page.on('download', (d) => seen.push(d.suggestedFilename()));
  await downloadButton(page).click();
  await expect(downloadButton(page)).toBeDisabled();
  await downloadButton(page).click({ force: true });
  await expect.poll(() => seen.length, { timeout: 30_000 }).toBe(count);
  await expect(downloadButton(page)).toBeEnabled({ timeout: 10_000 });
  await page.waitForTimeout(500);
  return seen;
}

test.describe('where the browser can share files', () => {
  test.beforeEach(async ({ page }) => {
    await stubShareSheet(page);
    await page.goto('/');
  });

  test('empty or whitespace-only text disables sharing and asks for some text', async ({
    page,
  }) => {
    await expectAsksForText(page, id['share.share']);
    await note(page).fill('   \n\n  \t ');
    await page.waitForTimeout(400);
    await expectAsksForText(page, id['share.share']);
    await expect(
      page.getByRole('button', { name: id['share.download'], includeHidden: true }),
    ).toHaveCount(0);
  });

  test('shares 1 page as coret-01.png', async ({ page }) => {
    await fillWithPages(page, 1);
    await shareButton(page).click();
    await expect.poll(async () => (await sharedFiles(page)).length).toBe(1);
    expect(await sharedFiles(page)).toEqual([
      [{ name: 'coret-01.png', type: 'image/png', matchesPage: true }],
    ]);
  });

  test('at exactly 20 pages, shares all 20 images in page order', async ({ page }) => {
    test.slow();
    await fillWithPages(page, 20);
    await expect(downloadButton(page)).toHaveCount(0);
    await shareButton(page).click();
    await expect.poll(async () => (await sharedFiles(page)).length).toBe(1);
    const [files] = await sharedFiles(page);
    expect(files.map((f) => f.name)).toEqual(names(20));
    expect(files.every((f) => f.matchesPage && f.type === 'image/png')).toBe(true);
  });

  test('at 21 pages, offers download instead with a too-many message, and saves all 21', async ({
    page,
  }) => {
    test.slow();
    await fillWithPages(page, 21);
    await expect(shareButton(page)).toHaveCount(0);
    await expect(page.getByText(id['share.tooMany'])).toBeVisible();
    expect(await downloadAll(page, 21)).toEqual(names(21));
  });

  test('cancelling the share sheet shows no error and leaves the text and preview alone', async ({
    page,
  }) => {
    await fillWithPages(page, 2);
    const text = await note(page).inputValue();
    await page.evaluate(() => {
      (window as unknown as { __shareFails: string }).__shareFails = 'abort';
    });
    await shareButton(page).click();
    await page.waitForTimeout(300);
    await expect(page.getByRole('alert')).toHaveCount(0);
    expect(await note(page).inputValue()).toBe(text);
    await expect(preview(page)).toHaveAttribute('data-page-count', '2');
    await expect(preview(page)).toHaveAttribute('data-export', 'ready');
    await expect(shareButton(page)).toBeEnabled();
  });

  test('another share failure shows the error, and trying again shares', async ({ page }) => {
    await fillWithPages(page, 1);
    await page.evaluate(() => {
      (window as unknown as { __shareFails: string }).__shareFails = 'error';
    });
    await shareButton(page).click();
    const alert = page.getByRole('alert');
    await expect(alert).toContainText(id['share.error']);
    await expect(alert).not.toContainText(id['export.error']);
    await alert.getByRole('button', { name: id['export.retry'] }).click();
    await expect(alert).toHaveCount(0);
    await expect.poll(async () => (await sharedFiles(page)).length).toBe(1);
  });
});

test.describe("where the browser can't share files", () => {
  test.beforeEach(async ({ page }) => {
    await stubNoShareSheet(page);
    await page.goto('/');
  });

  test('empty text disables download and asks for some text', async ({ page }) => {
    await expectAsksForText(page, id['share.download']);
    await expect(
      page.getByRole('button', { name: id['share.share'], includeHidden: true }),
    ).toHaveCount(0);
  });

  test('offers download with a short explanation, and saves 1 page', async ({ page }) => {
    await fillWithPages(page, 1);
    await expect(shareButton(page)).toHaveCount(0);
    await expect(page.getByText(id['share.unsupported'])).toBeVisible();
    expect(await downloadAll(page, 1)).toEqual(names(1));
  });

  test('a second tap while downloading does not save the files again', async ({ page }) => {
    await fillWithPages(page, 3);
    expect(await doubleTapDownload(page, 3)).toEqual(names(3));
  });

  test('saves all 20 pages, named in page order', async ({ page }) => {
    test.slow();
    await fillWithPages(page, 20);
    expect(await downloadAll(page, 20)).toEqual(names(20));
  });
});
