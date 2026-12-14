import { expect, test, type Page } from '@playwright/test';
import en from '../src/i18n/en.json' with { type: 'json' };
import id from '../src/i18n/id.json' with { type: 'json' };
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { contrast } from '../src/render/contrast';
import { backToWriting, openMenu, openPreview } from './helpers';

// M1-T15a: the writing screen shows only the note, the menu and "Pratinjau & bagikan";
// everything else is in the preview view or the menu (decisions/2026-12-13-writing-first-redesign.md).

const TEXT = 'Baris pertama.\n\nBaris ketiga, dengan emoji 👨‍👩‍👧‍👦 dan spasi  ganda.\n';

const note = (page: Page) => page.locator('textarea#note');
const previewView = (page: Page) => page.locator('.preview-view');
const previewButton = (page: Page) => page.locator('.preview-button');
const menuButton = (page: Page) => page.locator('.menu-button');
const menuPanel = (page: Page) => page.locator('#menu-panel');
const settings = (page: Page) => page.evaluate(() => localStorage.getItem('coret:settings'));

for (const [width, height] of [
  [360, 780],
  [1280, 800],
] as const) {
  test(`at ${width}×${height}, a first visit shows only the field, the menu and the preview button`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(previewButton(page)).toBeVisible();
    await expect(note(page)).toBeVisible();
    await expect(note(page)).toHaveValue('');
    await expect(note(page)).toHaveAttribute('placeholder', 'Tuangkan pikiranmu di sini');
    await expect(menuButton(page)).toBeVisible();
    await expect(menuButton(page)).toHaveText(id['menu.label']);
    await expect(previewButton(page)).toHaveText(id['preview.open']);
    // The cursor is in the field on load (autofocus), so typing starts at once.
    await expect(note(page)).toBeFocused();

    // Exactly two visible buttons, and no other control, page or heading.
    await expect(page.locator('button:visible')).toHaveCount(2);
    await expect(page.locator('input:visible, select:visible, canvas:visible')).toHaveCount(0);
    for (const label of [id['size.label'], id['look.label'], id['lang.label']]) {
      await expect(page.getByRole('group', { name: label })).toHaveCount(0);
    }
    await expect(page.locator('input#name')).toBeHidden();
    await expect(page.getByRole('heading')).toHaveCount(0);
    await expect(previewView(page)).toBeHidden();
    await expect(page.locator('.write-hint')).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  });
}

test('the English placeholder is "Pour your thoughts here"', async ({ page }) => {
  await page.goto('/');
  await openMenu(page);
  await page.getByRole('button', { name: id['lang.en.name'] }).click();
  await expect(note(page)).toHaveAttribute('placeholder', 'Pour your thoughts here');
  await expect(previewButton(page)).toHaveText(en['preview.open']);
  await expect(menuButton(page)).toHaveText(en['menu.label']);
});

test('with no text the preview button is disabled, and a tap asks for text and stays on writing', async ({
  page,
}) => {
  await page.goto('/');
  for (const text of ['', '   \n\n  \t ']) {
    await note(page).fill(text);
    await expect(previewButton(page)).toHaveAttribute('aria-disabled', 'true');
    // Playwright waits for aria-disabled buttons to enable; force sends the tap anyway.
    await previewButton(page).click({ force: true });
    const hint = page.locator('.write-hint');
    await expect(hint).toBeVisible();
    await expect(hint).toHaveText(id['share.empty']);
    await expect(hint).toHaveAttribute('role', 'status');
    await expect(previewView(page)).toBeHidden();
    await expect(note(page)).toBeFocused();
    await expect(note(page)).toHaveValue(text);
  }
  // The next input hides the hint and enables the button.
  await page.keyboard.type('Halo');
  await expect(page.locator('.write-hint')).toBeHidden();
  await expect(previewButton(page)).toHaveAttribute('aria-disabled', 'false');
});

test('one tap opens the preview with every page and its controls; back keeps the text and the caret', async ({
  page,
}) => {
  await page.goto('/');
  await note(page).fill(TEXT);
  await note(page).evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(5, 12));

  await previewButton(page).click();
  await expect(previewView(page)).toBeVisible();
  await expect(note(page)).toBeHidden();
  await expect(page.locator('.back-button')).toBeFocused();
  await expect(page.locator('.back-button')).toHaveText(id['preview.back']);
  for (const label of [id['size.label'], id['look.label']]) {
    await expect(page.getByRole('group', { name: label })).toBeVisible();
  }
  await expect(page.locator('input#name')).toBeVisible();
  await expect(page.locator('.share-bar button')).toBeVisible();
  const canvases = page.locator('canvas.page-canvas');
  await expect(canvases.first()).toBeVisible();
  const count = await canvases.count();
  await expect(page.locator('.preview-pages > li .copy-alt-button')).toHaveCount(count);

  await page.getByRole('button', { name: id['look.gelap'], exact: true }).click();
  await expect(canvases.first()).toHaveAttribute('data-look', 'gelap');

  await page.locator('.back-button').click();
  await expect(note(page)).toBeVisible();
  await expect(previewView(page)).toBeHidden();
  await expect(note(page)).toBeFocused();
  expect(await note(page).inputValue()).toBe(TEXT);
  expect(
    await note(page).evaluate((el: HTMLTextAreaElement) => [el.selectionStart, el.selectionEnd]),
  ).toEqual([5, 12]);
  // Back popped the one entry that opening pushed.
  expect(await page.evaluate(() => history.state)).toBeNull();
});

test("the phone's back gesture returns to writing instead of leaving the site", async ({
  page,
}) => {
  await page.goto('/');
  await note(page).fill(TEXT);
  const lengthBefore = await page.evaluate(() => history.length);
  await openPreview(page);
  // A second tap can't stack another history entry.
  await previewButton(page).evaluate((el: HTMLElement) => el.click());
  expect(await page.evaluate(() => history.length)).toBe(lengthBefore + 1);

  await page.goBack();
  await expect(note(page)).toBeVisible();
  await expect(previewView(page)).toBeHidden();
  expect(new URL(page.url()).pathname).toBe('/');
  expect(await note(page).inputValue()).toBe(TEXT);
});

test('a reload with the preview open opens the writing view', async ({ page }) => {
  await page.goto('/');
  await note(page).fill(TEXT);
  await openPreview(page);
  await page.reload();
  await expect(previewButton(page)).toBeVisible();
  await expect(note(page)).toBeVisible();
  await expect(previewView(page)).toBeHidden();
  expect(await page.evaluate(() => history.state)).toBeNull();
});

test('the menu reaches the language toggle and "Kosongkan catatan" in two taps each', async ({
  page,
}) => {
  await page.goto('/');
  await note(page).fill(TEXT);

  await menuButton(page).click();
  await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true');
  // A disclosure button over plain buttons, not an ARIA menu (M1-T15b review point 2).
  await expect(menuButton(page)).not.toHaveAttribute('aria-haspopup');
  await expect(menuButton(page)).toHaveAttribute('aria-controls', 'menu-panel');
  await expect(page.locator('[role="menu"], [role^="menuitem"]')).toHaveCount(0);
  await page.getByRole('button', { name: id['lang.en.name'] }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(note(page)).toHaveAttribute('placeholder', en['note.placeholder']);
  await expect(previewButton(page)).toHaveText(en['preview.open']);
  await expect(menuPanel(page)).toHaveCount(0);
  await expect(menuButton(page)).toBeFocused();
  expect(await note(page).inputValue()).toBe(TEXT);

  await expect.poll(() => page.evaluate(() => localStorage.getItem('coret:draft'))).not.toBeNull();
  await menuButton(page).click();
  await page.getByRole('button', { name: en['note.clear'] }).click();
  await expect(note(page)).toHaveValue('');
  await expect(note(page)).toBeFocused();
  await expect(menuPanel(page)).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('coret:draft'))).toBeNull();
});

test('Escape or a tap outside closes the menu and changes nothing', async ({ page }) => {
  await page.goto('/');
  await note(page).fill(TEXT);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('coret:draft'))).not.toBeNull();
  const before = {
    text: await note(page).inputValue(),
    lang: await page.locator('html').getAttribute('lang'),
    settings: await settings(page),
    draft: await page.evaluate(() => localStorage.getItem('coret:draft')),
  };
  const after = async () => ({
    text: await note(page).inputValue(),
    lang: await page.locator('html').getAttribute('lang'),
    settings: await settings(page),
    draft: await page.evaluate(() => localStorage.getItem('coret:draft')),
  });

  await openMenu(page);
  await page.keyboard.press('Escape');
  await expect(menuPanel(page)).toHaveCount(0);
  await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(menuButton(page)).toBeFocused();
  expect(await after()).toEqual(before);

  await openMenu(page);
  const box = (await note(page).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height - 20);
  await expect(menuPanel(page)).toHaveCount(0);
  await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
  expect(await after()).toEqual(before);
  await expect(previewView(page)).toBeHidden();
});

test('size, look, name and language are remembered after a reload', async ({ page }) => {
  await page.goto('/');
  await note(page).fill(TEXT);
  await openPreview(page);
  await page.getByRole('button', { name: id['size.9:16.name'] }).click();
  await page.getByRole('button', { name: id['look.hijau'], exact: true }).click();
  await page.locator('input#name').fill('Didit');
  await openMenu(page);
  await page.getByRole('button', { name: id['lang.en.name'] }).click();

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(note(page)).toHaveValue(TEXT);
  await openPreview(page);
  await expect(page.getByRole('button', { name: en['size.9:16.name'] })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('button', { name: en['look.hijau'], exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('input#name')).toHaveValue('Didit');
  await backToWriting(page);
});

// M1-T15b: page count, desktop column, keyboard and contrast, and the T15a review points.

const sample = readFileSync(
  fileURLToPath(new URL('../.factory/fixtures/sample-600-id.txt', import.meta.url)),
  'utf8',
);
const preview = (page: Page) => page.locator('section.preview');
const pageCountText = (page: Page) => page.locator('.page-count');
const compact = (s: string) => s.replace(/\s+/g, '');

/** Fills the note and waits until the (hidden) preview has laid out exactly this text. */
async function fillAndWait(page: Page, text: string) {
  await note(page).fill(text);
  await expect
    .poll(async () =>
      compact(
        (
          await page
            .locator('canvas.page-canvas')
            .evaluateAll((cs) => cs.map((c) => c.getAttribute('aria-label') ?? ''))
        ).join(''),
      ),
    )
    .toBe(compact(text));
  return Number(await preview(page).getAttribute('data-page-count'));
}

const countLabel = (strings: typeof id, n: number) =>
  strings[n === 1 ? 'count.pages.one' : 'count.pages.other'].replace('{n}', String(n));

for (const lang of ['id', 'en'] as const) {
  test(`the page count matches the preview, follows edits, and is absent when empty, in ${lang}`, async ({
    page,
  }) => {
    const strings = lang === 'en' ? en : id;
    await page.goto('/');
    if (lang === 'en') {
      await openMenu(page);
      await page.getByRole('button', { name: id['lang.en.name'] }).click();
    }
    await expect(pageCountText(page)).toBeEmpty();

    const samplePages = await fillAndWait(page, sample);
    expect(samplePages).toBeGreaterThan(1);
    await expect(pageCountText(page)).toHaveText(countLabel(strings, samplePages));

    const onePage = await fillAndWait(page, 'Halo');
    expect(onePage).toBe(1);
    await expect(pageCountText(page)).toHaveText(countLabel(strings, 1));

    // An edit: half the sample.
    const half = sample.slice(0, Math.floor(sample.length / 2));
    const halfPages = await fillAndWait(page, half);
    await expect(pageCountText(page)).toHaveText(countLabel(strings, halfPages));
    expect(halfPages).toBeLessThan(samplePages);

    // The count equals what the preview view shows.
    await openPreview(page);
    await expect(page.locator('canvas.page-canvas')).toHaveCount(halfPages);
    await backToWriting(page);

    await note(page).fill('');
    await expect(pageCountText(page)).toBeEmpty();
    await note(page).fill('   \n ');
    await page.waitForTimeout(400);
    await expect(pageCountText(page)).toBeEmpty();
  });
}

test.describe('at 1280 px', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('the note is one centred column of readable width, and a long line wraps inside it', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(previewButton(page)).toBeVisible();
    const longLine = 'kata '.repeat(400).trim();
    await note(page).fill(longLine);
    const box = (await note(page).boundingBox())!;
    expect(box.width).toBeLessThanOrEqual(760);
    expect(box.width).toBeGreaterThan(400);
    const left = box.x;
    const right = 1280 - (box.x + box.width);
    expect(Math.abs(left - right)).toBeLessThanOrEqual(2);
    // Wraps: no sideways scrolling inside the field or the page.
    expect(
      await note(page).evaluate((el: HTMLTextAreaElement) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      1280,
    );
    // The bar lines up with the text column.
    const bar = (await page.locator('.bar-slot').boundingBox())!;
    expect(Math.abs(bar.x - box.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(bar.x + bar.width - (box.x + box.width))).toBeLessThanOrEqual(1);
  });
});

test.describe('at 360 px', () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test('nothing scrolls sideways, empty, with the sample and its page count, or with the menu open', async ({
    page,
  }) => {
    await page.goto('/');
    const scrollWidth = () => page.evaluate(() => document.documentElement.scrollWidth);
    await expect(previewButton(page)).toBeVisible();
    expect(await scrollWidth()).toBeLessThanOrEqual(360);
    await fillAndWait(page, sample);
    await expect(pageCountText(page)).not.toBeEmpty();
    expect(await scrollWidth()).toBeLessThanOrEqual(360);
    // The count, menu and preview button share one row.
    const rows = await page
      .locator('.bar-actions > *')
      .evaluateAll(
        (els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().top))).size,
      );
    expect(rows).toBeLessThanOrEqual(2);
    await openMenu(page);
    expect(await scrollWidth()).toBeLessThanOrEqual(360);
    const panel = (await menuPanel(page).boundingBox())!;
    expect(panel.x).toBeGreaterThanOrEqual(0);
    expect(panel.x + panel.width).toBeLessThanOrEqual(360);
  });
});

test.describe('typing at the end of the sample on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the line being typed stays clear of the bar and menu, and the page never scrolls sideways', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'webkit', 'The plan checks this in WebKit (iPhone)');
    await page.goto('/');
    await note(page).fill(sample);
    await note(page).evaluate((el: HTMLTextAreaElement) => {
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
    const typed = ' Ditambah empat puluh huruf di akhirnya!';
    expect(typed).toHaveLength(40);
    const scrollXs: number[] = [];
    for (const ch of typed) {
      await page.keyboard.type(ch);
      scrollXs.push(await page.evaluate(() => window.scrollX));
    }
    expect(await note(page).inputValue()).toBe(sample + typed);
    expect(scrollXs.every((x) => x === 0)).toBe(true);

    // Where the caret's line is on screen, measured with a mirror of the field.
    const caret = await note(page).evaluate((ta: HTMLTextAreaElement) => {
      const cs = getComputedStyle(ta);
      const mirror = document.createElement('div');
      for (const prop of [
        'boxSizing',
        'width',
        'paddingTop',
        'paddingRight',
        'paddingBottom',
        'paddingLeft',
        'borderTopWidth',
        'borderRightWidth',
        'borderBottomWidth',
        'borderLeftWidth',
        'fontFamily',
        'fontSize',
        'fontWeight',
        'lineHeight',
        'letterSpacing',
        'whiteSpace',
        'overflowWrap',
        'wordBreak',
        'tabSize',
      ] as const) {
        mirror.style[prop] = cs[prop];
      }
      mirror.style.width = `${ta.clientWidth}px`;
      mirror.style.boxSizing = 'border-box';
      mirror.style.position = 'absolute';
      mirror.style.visibility = 'hidden';
      mirror.style.left = '-9999px';
      mirror.style.top = '0';
      mirror.textContent = ta.value.slice(0, ta.selectionEnd);
      const mark = document.createElement('span');
      mark.textContent = '\u200b';
      mirror.appendChild(mark);
      document.body.appendChild(mirror);
      const top = ta.getBoundingClientRect().top + mark.offsetTop - ta.scrollTop;
      const height = parseFloat(cs.lineHeight);
      mirror.remove();
      return { top, bottom: top + height };
    });
    const bar = (await page.locator('.bar-slot').boundingBox())!;
    expect(caret.top).toBeGreaterThanOrEqual(bar.y + bar.height - 0.5);
    expect(caret.bottom).toBeLessThanOrEqual(844);
    await expect(menuPanel(page)).toHaveCount(0);
  });
});

/** The colour of an element's text and of the first opaque background behind it, as #rrggbb. */
function colours(page: Page, selector: string) {
  return page.locator(selector).evaluate((el) => {
    const hex = (c: string) => {
      const [r, g, b] = c.match(/[\d.]+/g)!.map(Number);
      return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
    };
    const opaque = (c: string) => {
      const parts = c.match(/[\d.]+/g);
      return parts !== null && (parts.length < 4 || Number(parts[3]) === 1);
    };
    let node: Element | null = el;
    let background = 'rgb(255, 255, 255)';
    while (node) {
      const bg = getComputedStyle(node).backgroundColor;
      if (opaque(bg)) {
        background = bg;
        break;
      }
      node = node.parentElement;
    }
    return {
      text: hex(getComputedStyle(el).color),
      background: hex(background),
      fontSize: parseFloat(getComputedStyle(el).fontSize),
    };
  });
}

test('the page count, the hint and the bar buttons have 4.5:1 contrast, and the count is quieter than the text', async ({
  page,
}) => {
  await page.goto('/');
  // Empty: the dimmed preview button and the hint.
  await previewButton(page).click({ force: true });
  await expect(page.locator('.write-hint')).toBeVisible();
  const ratios: Record<string, number> = {};
  for (const [name, selector] of [
    ['hint', '.write-hint'],
    ['menu button', '.menu-button'],
    ['preview button, disabled', '.preview-button'],
  ] as const) {
    const c = await colours(page, selector);
    ratios[name] = contrast(c.text, c.background);
  }
  await fillAndWait(page, sample);
  await expect(pageCountText(page)).not.toBeEmpty();
  for (const [name, selector] of [
    ['page count', '.page-count'],
    ['preview button', '.preview-button'],
  ] as const) {
    const c = await colours(page, selector);
    ratios[name] = contrast(c.text, c.background);
  }
  for (const [name, ratio] of Object.entries(ratios)) {
    expect(ratio, `${name} contrast ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
  }
  test.info().annotations.push({
    type: 'contrast',
    description: Object.entries(ratios)
      .map(([n, r]) => `${n} ${r.toFixed(2)}:1`)
      .join(', '),
  });
  const count = await colours(page, '.page-count');
  const text = await colours(page, 'textarea#note');
  expect(count.fontSize).toBeLessThan(text.fontSize);
});

test('the note does not move when the app starts and the bar appears', async ({ page }) => {
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\/assets\/index-[^/]+\.js$/, async (route) => {
    await released;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  await expect(note(page)).toBeVisible();
  expect(await page.locator('#app').evaluate((el) => el.childElementCount)).toBe(0);
  const before = (await note(page).boundingBox())!;
  release();
  await expect(previewButton(page)).toBeVisible({ timeout: 15_000 });
  const after = (await note(page).boundingBox())!;
  expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(1);
});

test('forward after the note was cleared stays on writing', async ({ page }) => {
  await page.goto('/');
  await note(page).fill(TEXT);
  await openPreview(page);
  await page.locator('.back-button').click();
  await expect(note(page)).toBeVisible();
  await openMenu(page);
  await page.getByRole('button', { name: id['note.clear'] }).click();
  await expect(note(page)).toHaveValue('');

  await page.goForward();
  await page.waitForTimeout(300);
  await expect(note(page)).toBeVisible();
  await expect(previewView(page)).toBeHidden();
  await expect(page.locator('.preview-empty')).toBeHidden();
  expect(await page.evaluate(() => history.state)).toBeNull();
  expect(new URL(page.url()).pathname).toBe('/');
});

test('the bar comes before the note in tab order', async ({ page }) => {
  await page.goto('/');
  await expect(previewButton(page)).toBeVisible();
  const barFirst = await page.evaluate(() => {
    const bar = document.querySelector('.writing-bar')!;
    const field = document.getElementById('note')!;
    return Boolean(bar.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(barFirst).toBe(true);
  await menuButton(page).focus();
  await page.keyboard.press('Tab');
  await expect(previewButton(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(note(page)).toBeFocused();
});

for (const earlier of ['', 'Halo'] as const) {
  test(`pasting and opening the preview at once never shows ${earlier ? 'the earlier pages' : 'the empty message'}`, async ({
    page,
  }) => {
    await page.goto('/');
    if (earlier) await fillAndWait(page, earlier);
    await expect(previewButton(page)).toBeVisible();
    // Record every frame of the preview view until the pages for the new text are shown.
    await page.evaluate(
      ({ earlier, emptyHint }) => {
        const w = window as unknown as { __frames: string[] };
        w.__frames = [];
        const tick = () => {
          const view = document.querySelector<HTMLElement>('.preview-view')!;
          if (!view.hidden) {
            const shown = (el: Element | null) =>
              el !== null && (el as HTMLElement).offsetParent !== null;
            if (shown(document.querySelector('.preview-empty'))) w.__frames.push('empty message');
            const notes = [...document.querySelectorAll('.share-note')].filter(shown);
            if (notes.some((n) => n.textContent === emptyHint)) w.__frames.push('write hint');
            const labels = [...document.querySelectorAll('canvas.page-canvas')]
              .filter(shown)
              .map((c) => c.getAttribute('aria-label'));
            if (earlier && labels.includes(earlier)) w.__frames.push('earlier pages');
            if (labels.length > 1) return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { earlier, emptyHint: id['share.empty'] },
    );
    // Paste and tap in the same task, well inside the 150 ms typing delay.
    await page.evaluate((text) => {
      const field = document.getElementById('note') as HTMLTextAreaElement;
      field.value = text;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector<HTMLButtonElement>('.preview-button')!.click();
    }, sample);
    await expect(previewView(page)).toBeVisible();
    await expect.poll(() => page.locator('canvas.page-canvas:visible').count()).toBeGreaterThan(1);
    expect(
      await page.evaluate(() => (window as unknown as { __frames: string[] }).__frames),
    ).toEqual([]);
  });
}
