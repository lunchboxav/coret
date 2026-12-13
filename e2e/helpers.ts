import { expect, type Page } from '@playwright/test';

// M1-T15: the pages and their controls live in a preview view, and the language toggle
// and "Kosongkan catatan" in a menu. Tests reach them only through these helpers, so a
// later move of a button touches one place (decisions/2026-12-13-writing-preview-views.md).

const previewView = (page: Page) => page.locator('.preview-view');
const note = (page: Page) => page.locator('textarea#note');

/** Opens the preview view with one tap on "Pratinjau & bagikan". Does nothing if it's already open. */
export async function openPreview(page: Page): Promise<void> {
  if (await previewView(page).isVisible()) return;
  await page.locator('.preview-button').click();
  await expect(previewView(page)).toBeVisible();
  await expect(note(page)).toBeHidden();
}

/** Goes back to the writing view with the back button. Does nothing if it's already showing. */
export async function backToWriting(page: Page): Promise<void> {
  if (!(await previewView(page).isVisible())) return;
  await page.locator('.back-button').click();
  await expect(note(page)).toBeVisible();
}

/** Opens the menu on the writing view (going back to it first if needed). */
export async function openMenu(page: Page): Promise<void> {
  await backToWriting(page);
  const button = page.locator('.menu-button');
  if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click();
  await expect(page.locator('#menu-panel')).toBeVisible();
}
