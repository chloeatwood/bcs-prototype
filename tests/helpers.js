// Shared helpers for the end-to-end checks. Each test gets a fresh browser context,
// so localStorage (the demo "database") starts from the seed data every time.
import { test as base, expect } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      // Ignore font/network loads (e.g. Google Fonts blocked offline); fail on app errors.
      if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text());
    });
    await use(page);
    expect(errors, 'no JavaScript errors on the page').toEqual([]);
  },
});
export { expect };

export const go = (page, hash) => page.goto(`./#${hash}`);
export const body = (page) => page.locator('body');

export const isoInDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Click the nth selectable day in the visible calendar. */
export const pickDay = (page, nth = 0) => page.locator('.cal__day:not([aria-disabled="true"])').nth(nth).click();

export async function fillCheckout(page, card = '4242424242424242') {
  await page.getByLabel('Full name').fill('Test Person');
  await page.getByLabel('Phone').fill('5155550123');
  await page.getByLabel('Email for confirmation').fill('test@example.com');
  if (await page.getByLabel('Card number').count()) {
    await page.getByLabel('Name on card').fill('Test Person');
    await page.getByLabel('Card number').fill(card);
    await page.getByLabel('Expiry').fill('1230');
    await page.getByLabel('Security code').fill('123');
  }
  await page.getByRole('checkbox', { name: /I agree to the BCS terms/ }).check();
}

export const submit = (page) => page.locator('main form button[type=submit]').click();

export async function signIn(page, email) {
  await go(page, '/signin');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('demo1234');
  await submit(page);
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
}

/** Keyboard only: press Tab (or Shift+Tab) until the focused element's name matches. */
export async function tabTo(page, pattern, { back = false, max = 120 } = {}) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press(back ? 'Shift+Tab' : 'Tab');
    const name = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return '';
      const label = el.labels?.[0]?.innerText || '';
      return `${el.getAttribute('aria-label') || ''} ${label} ${el.innerText || ''}`.trim();
    });
    if (pattern.test(name)) return name;
  }
  throw new Error(`Could not reach ${pattern} with the keyboard`);
}
