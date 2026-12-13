import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page, type Request } from '@playwright/test';
import id from '../src/i18n/id.json' with { type: 'json' };
import { openPreview } from './helpers';

const sample = readFileSync(
  fileURLToPath(new URL('../.factory/fixtures/sample-600-id.txt', import.meta.url)),
  'utf8',
);
const headersFile = readFileSync(
  fileURLToPath(new URL('../public/_headers', import.meta.url)),
  'utf8',
);

/** Every 10-character run of the sample, whitespace runs left out. */
const runs = [
  ...new Set(
    Array.from({ length: sample.length - 9 }, (_, i) => sample.slice(i, i + 10)).filter((r) =>
      r.trim(),
    ),
  ),
];

type Recorded = { url: string; text: string };

/** URL, headers and body of a request, as sent and URL-decoded. */
async function record(request: Request): Promise<Recorded> {
  const headers = await request.allHeaders();
  const raw = [
    request.url(),
    ...Object.entries(headers).map(([k, v]) => `${k}: ${v}`),
    request.postData() ?? '',
  ].join('\n');
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw.replace(/\+/g, ' '));
  } catch {
    // Not valid percent-encoding: the raw text is still checked.
  }
  return { url: request.url(), text: `${raw}\n${decoded}` };
}

/** Before the app loads: no share sheet (so download is offered), a recording clipboard, and a CSP violation log. */
async function prepare(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __copied: string[]; __violations: string[] };
    w.__copied = [];
    w.__violations = [];
    for (const key of ['canShare', 'share']) {
      Object.defineProperty(navigator, key, { configurable: true, value: undefined });
    }
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      get: () => ({ writeText: (t: string) => (w.__copied.push(t), Promise.resolve()) }),
    });
    document.addEventListener('securitypolicyviolation', (e) =>
      w.__violations.push(`${e.violatedDirective} ${e.blockedURI}`),
    );
  });
}

test('the full flow sends no part of the text anywhere, talks only to its own origin, and stores only the draft and settings', async ({
  page,
  baseURL,
}) => {
  test.slow();
  const pending: Promise<Recorded>[] = [];
  page.on('request', (r) => pending.push(record(r)));
  await prepare(page);
  await page.goto('/');

  // Type the sample and wait for the preview and its images.
  await page.locator('textarea#note').fill(sample);
  const preview = page.locator('section.preview');
  await expect(preview).toHaveAttribute('data-export', 'ready', { timeout: 60_000 });
  const pages = Number(await preview.getAttribute('data-page-count'));
  expect(pages).toBeGreaterThan(1);

  // Download every page, from the preview view (M1-T15).
  await openPreview(page);
  const downloads: string[] = [];
  page.on('download', (d) => downloads.push(d.suggestedFilename()));
  await page.getByRole('button', { name: id['share.download'] }).click();
  await expect.poll(() => downloads.length, { timeout: 30_000 }).toBe(pages);

  // Copy each page's alt text.
  const copyButtons = page.locator('.copy-alt-button');
  for (let i = 0; i < pages; i++) await copyButtons.nth(i).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __copied: string[] }).__copied.length))
    .toBe(pages);
  await page.waitForTimeout(500);

  const requests = await Promise.all(pending);
  expect(requests.length).toBeGreaterThan(0);

  // 1. No request carries any 10-character run of the sample.
  const leaks = requests.flatMap((r) =>
    runs.filter((run) => r.text.includes(run)).map((run) => `${r.url} contains "${run}"`),
  );
  expect(leaks).toEqual([]);

  // 2. Every request goes to the site's own origin. blob: and data: URLs are local, by scheme.
  const own = new URL(baseURL!).origin;
  const foreign = requests
    .map((r) => r.url)
    .filter((u) => !/^(blob|data):/.test(u) && new URL(u).origin !== own);
  expect(foreign).toEqual([]);

  // 3. Storage holds only the draft and the settings.
  const storage = await page.evaluate(async () => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
    databases: indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : [],
    caches: 'caches' in window ? await caches.keys() : [],
  }));
  expect(storage.local).toContain('coret:draft');
  expect(storage.local.every((k) => k === 'coret:draft' || k === 'coret:settings')).toBe(true);
  expect(storage.session).toEqual([]);
  expect(storage.databases).toEqual([]);
  expect(storage.caches).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);

  // The policy blocked nothing the app needs.
  expect(
    await page.evaluate(() => (window as unknown as { __violations: string[] }).__violations),
  ).toEqual([]);
});

test('the built page carries the same policy as public/_headers, with connect-src none', async ({
  page,
}) => {
  await page.goto('/');
  const meta = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute('content');
  expect(meta).toContain("connect-src 'none'");
  const header = headersFile.match(/Content-Security-Policy:\s*(.+)/)![1];
  expect(header).toContain("frame-ancestors 'none'");
  expect(meta).toBe(
    header
      .split(';')
      .map((d) => d.trim())
      .filter((d) => !d.startsWith('frame-ancestors'))
      .join('; '),
  );
  expect(headersFile).toContain('Referrer-Policy: no-referrer');
  expect(headersFile).toContain('X-Content-Type-Options: nosniff');
});

test('the policy stops the page from sending anything', async ({ page }) => {
  await page.goto('/');
  const outcome = await page.evaluate(async () => {
    try {
      await fetch('/ping', { method: 'POST', body: 'secret' });
      return 'sent';
    } catch {
      return 'blocked';
    }
  });
  expect(outcome).toBe('blocked');
});
