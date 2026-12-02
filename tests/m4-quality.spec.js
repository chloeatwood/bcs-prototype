// M4 — Quality: keyboard access (P14), empty/error states (P15), Mock labels (P16), mobile (P17)
import { body, expect, go, isoInDays, tabTo, test } from './helpers.js';

const focusedName = (page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.innerText || document.activeElement?.id);

test('K1 skip link appears on first Tab and moves focus to the main content', async ({ page }) => {
  await go(page, '/rooms');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  expect((await skip.boundingBox()).width).toBeGreaterThan(50); // visible, not 1px
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('K2 focused controls show a visible focus ring', async ({ page }) => {
  await go(page, '/rooms/meeting');
  await tabTo(page, /Team meetings/);
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  expect(outline).not.toBe('none');
  await tabTo(page, /\(today\)/);
  expect(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle)).not.toBe('none');
});

test('K3 no positive tabindex anywhere in the main screens', async ({ page }) => {
  for (const route of ['/', '/rooms/meeting', `/rooms/meeting/addons?date=${isoInDays(6)}&start=600&hours=2&guests=8&event=Other`, '/transport/ride', '/donate/amount?mode=anon']) {
    await go(page, route);
    expect(await page.locator('[tabindex]:not([tabindex="0"]):not([tabindex="-1"])').count()).toBe(0);
  }
});

test('K4 dialog traps focus, Escape closes it and focus returns to the opener', async ({ page }) => {
  await go(page, `/rooms/meeting/addons?date=${isoInDays(6)}&start=600&hours=2&guests=8&event=Other`);
  const opener = page.getByRole('button', { name: 'Choose or edit menu' });
  await opener.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('[role=dialog]'))).toBe(true);
  }
  await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(() => !!document.activeElement.closest('[role=dialog]'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('K5 calendar is one Tab stop and works with arrow keys and Enter', async ({ page }) => {
  await go(page, '/care/request');
  await tabTo(page, /\(today\)/);
  await page.keyboard.press('ArrowDown'); // one week later
  const label = await focusedName(page);
  await page.keyboard.press('Enter');
  await expect(page.locator('.cal__day--selected')).toHaveAttribute('aria-label', label);
  await page.keyboard.press('Tab'); // leaves the grid in one step
  expect(await page.evaluate(() => document.activeElement.classList.contains('cal__day'))).toBe(false);
  // Past days can be reached with arrows but not chosen.
  await page.reload();
  await tabTo(page, /\(today\)/);
  await page.keyboard.press('ArrowLeft');
  expect(await page.locator('.cal__day[aria-disabled="true"]').count()).toBeGreaterThan(0);
});

test('K6 main journey (room → checkout → receipt) works with the keyboard only', async ({ page }) => {
  await go(page, '/rooms');
  await tabTo(page, /^Book this room$/);
  await page.keyboard.press('Enter');
  await tabTo(page, /^Team meetings$/);
  await page.keyboard.press('Enter');
  await tabTo(page, /\(today\)/);
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await tabTo(page, /Guests/);
  await page.keyboard.type('6');
  await tabTo(page, /Continue to add-ons/);
  await page.keyboard.press('Enter');
  await expect(body(page)).toContainText('Make the room work for you');
  await tabTo(page, /Review & pay/);
  await page.keyboard.press('Enter');
  const typeInto = async (label, text) => { await tabTo(page, label); await page.keyboard.type(text); };
  await typeInto(/^Full name/, 'Kim Key');
  await typeInto(/^Phone/, '5155550123');
  await typeInto(/^Email for confirmation/, 'kim@example.com');
  await typeInto(/^Name on card/, 'Kim Key');
  await typeInto(/^Card number/, '4242424242424242');
  await typeInto(/^Expiry/, '1230');
  await typeInto(/^Security code/, '123');
  await tabTo(page, /I agree to the BCS terms/);
  await page.keyboard.press('Space');
  await tabTo(page, /^Pay \$/);
  await page.keyboard.press('Enter');
  await expect(body(page)).toContainText('Your room is reserved');
  await tabTo(page, /Download receipt/);
  await page.keyboard.press('Enter');
  await expect(body(page)).toContainText('Your receipt');
});

test('K7 failed submit moves focus to the first invalid field', async ({ page }) => {
  await go(page, '/signin');
  await page.locator('main form button[type=submit]').click();
  await expect(page.getByLabel('Email')).toBeFocused();
  await go(page, '/volunteer/drive');
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page.getByLabel('Full name')).toBeFocused();
});
