import { expect, test, type Page } from '@playwright/test';
import en from '../src/i18n/en.json' with { type: 'json' };
import id from '../src/i18n/id.json' with { type: 'json' };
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
  await expect(menuButton(page)).toHaveAttribute('aria-haspopup', 'menu');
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
