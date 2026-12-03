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

test('P15 bad links show a not-found message instead of a blank page', async ({ page }) => {
  const cases = {
    '/rooms/nope': 'Room not found', '/classes/nope': 'Class not found', '/packages/nope': 'Package not found',
    '/confirmation/XXX': 'Booking not found', '/receipt/XXX': 'Receipt not found', '/donate/thanks/XXX': 'Gift not found',
    '/volunteer/submitted/XXX': 'Application not found', '/no/such/page': 'Page not found', '/care/caregiver': 'Start your request first',
  };
  for (const [route, text] of Object.entries(cases)) {
    await go(page, route);
    await expect(body(page), route).toContainText(text);
  }
});

test('P15 a brand-new account shows empty states with a next step on every list', async ({ page }) => {
  await go(page, '/register');
  await page.getByLabel('First name').fill('Nia');
  await page.getByLabel('Last name').fill('New');
  await page.getByLabel('Email').fill('nia@example.com');
  await page.getByLabel('Password', { exact: true }).fill('a-long-password');
  await page.getByLabel('Confirm password').fill('a-long-password');
  await page.getByRole('checkbox', { name: /I agree/ }).check();
  await page.locator('main form button[type=submit]').click();
  const empties = { bookings: 'No upcoming bookings.', rides: 'No rides yet.', care: 'No home care visits yet.', invoices: 'No paid bookings yet.', reminders: 'No reminders set.' };
  for (const [tab, text] of Object.entries(empties)) {
    await go(page, `/account?tab=${tab}`);
    await expect(body(page)).toContainText(text);
  }
  await go(page, '/donate/history');
  await expect(body(page)).toContainText('No gifts yet');
});

test('P16 every mocked feature shows a Mock badge', async ({ page }) => {
  const mocked = ['/signin', '/register', '/forgot', '/donate/amount?mode=anon', '/volunteer/drive'];
  for (const route of mocked) {
    await go(page, route);
    await expect(page.locator('main [data-mock]').first(), route).toBeVisible();
  }
  await expect(page.locator('footer [data-mock]')).toBeVisible();
  await go(page, `/rooms/meeting/addons?date=${isoInDays(6)}&start=600&hours=2&guests=8&event=Other`);
  await page.getByRole('button', { name: /Review & pay/ }).click();
  await expect(page.locator('main [data-mock]')).toHaveCount(2); // payment + reminders
  await page.goto('./#/signin');
  await page.getByLabel('Email').fill('client@bcs.demo');
  await page.getByLabel('Password').fill('demo1234');
  await page.locator('main form button[type=submit]').click();
  for (const tab of ['rides', 'care', 'reminders', 'invoices']) {
    await go(page, `/account?tab=${tab}`);
    await expect(page.locator('main [data-mock]').first(), tab).toBeVisible();
  }
});

test.describe('P17 phone layout (390×844)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('no sideways scrolling on the main screens', async ({ page }) => {
    const routes = ['/', '/rooms', '/rooms/meeting', `/rooms/meeting/addons?date=${isoInDays(6)}&start=600&hours=2&guests=8&event=Other`,
      '/classes', '/transport/ride', '/transport/shuttle', '/care/request', '/donate', '/donate/amount?mode=anon', '/packages/event', '/fees', '/signin'];
    for (const route of routes) {
      await go(page, route);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, route).toBeLessThanOrEqual(0);
    }
  });

  test('menu button opens the navigation; main journey completes on a phone', async ({ page }) => {
    await go(page, '/');
    await expect(page.getByRole('link', { name: 'Fees' })).toBeHidden();
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(page.getByRole('link', { name: 'Fees' })).toBeVisible();
    await page.getByRole('link', { name: 'Fees' }).click();
    await expect(page.getByRole('link', { name: 'Fees' })).toBeHidden(); // closes after navigating

    await go(page, '/rooms/meeting');
    await page.getByRole('button', { name: 'Team meetings' }).click();
    await page.locator('.cal__day:not([aria-disabled="true"])').nth(5).click();
    await page.getByLabel('Guests').fill('6');
    await page.getByRole('button', { name: 'Continue to add-ons' }).click();
    await page.getByRole('button', { name: /Review & pay/ }).click();
    await page.getByLabel('Full name').fill('Pat Phone');
    await page.getByLabel('Phone').fill('5155550123');
    await page.getByLabel('Email for confirmation').fill('pat@example.com');
    await page.getByLabel('Name on card').fill('Pat Phone');
    await page.getByLabel('Card number').fill('4242424242424242');
    await page.getByLabel('Expiry').fill('1230');
    await page.getByLabel('Security code').fill('123');
    await page.getByRole('checkbox', { name: /I agree to the BCS terms/ }).check();
    await page.locator('main form button[type=submit]').click();
    await expect(body(page)).toContainText('Your room is reserved');
    await page.screenshot({ path: 'test-results/phone-confirmation.png', fullPage: true });
  });
});
