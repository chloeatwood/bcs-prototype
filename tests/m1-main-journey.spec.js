// M1 — Foundation and main journey (WBS 6.2, 6.3, 6.4, 1.1, 4.2.1)
import { body, expect, fillCheckout, go, isoInDays, pickDay, signIn, submit, test } from './helpers.js';

test('P1 every service is reachable from Home', async ({ page }) => {
  await go(page, '/');
  await expect(page.locator('.service-card')).toHaveCount(7);
  for (const name of ['Book a room', 'Explore Classes', 'Shuttles & Rides', 'Home Care Services', 'Donations', 'Packages', 'Volunteer']) {
    await go(page, '/');
    await page.locator('.service-card', { hasText: name }).click();
    await expect(page.locator('main h2').first()).toBeVisible();
  }
});

test('P2 success: book a room, pay, get a receipt, see it in My account', async ({ page }) => {
  await signIn(page, 'client@bcs.demo');
  await go(page, '/rooms');
  await page.getByRole('link', { name: 'Book this room' }).first().click();
  await page.getByRole('button', { name: 'Team meetings' }).click();
  await pickDay(page, 5);
  await page.getByLabel('Guests').fill('10');
  await page.getByRole('button', { name: 'Continue to add-ons' }).click();
  await page.getByText('Projector', { exact: true }).click();
  await page.getByText('Portable speaker', { exact: true }).click();
  await expect(page.locator('.card--summary .detail-row--total')).toContainText('$75.00'); // 2h×$15 + $20 + $15 + $10
  await page.getByRole('button', { name: /Review & pay/ }).click();
  await fillCheckout(page);
  await submit(page);
  await expect(body(page)).toContainText('Your room is reserved');
  const ref = (await page.locator('.page-intro p').innerText()).match(/BCS-\S+?(?=\.)/)[0];
  await page.getByRole('link', { name: 'Download receipt' }).click();
  await expect(body(page)).toContainText('$75.00');
  await go(page, '/account');
  await expect(body(page)).toContainText(ref);
});

test('P2 alternate: conflicting time is blocked and a declined card is rejected', async ({ page }) => {
  await go(page, `/rooms/hall?date=${isoInDays(9)}&start=1080&hours=2`);
  await expect(page.getByRole('alert')).toContainText('Already booked');

  await go(page, `/rooms/meeting/addons?date=${isoInDays(6)}&start=600&hours=2&guests=8&event=Other`);
  await page.getByRole('button', { name: /Review & pay/ }).click();
  await submit(page);
  await expect(page.locator('.field__error')).not.toHaveCount(0);
  await fillCheckout(page, '4000000000000002');
  await submit(page);
  await expect(page.getByRole('alert')).toContainText('Payment declined');
});

test('P3 search finds a class; no-match shows an empty state', async ({ page }) => {
  await go(page, '/');
  await page.getByLabel('Search services').fill('Spanish');
  await page.getByLabel('Search services').press('Enter');
  await expect(body(page)).toContainText('Everyday Spanish');
  await go(page, '/search?q=zzzz');
  await expect(body(page)).toContainText('Nothing matched');
});

test('P3 fee changed by admin shows on the fee schedule', async ({ page }) => {
  await signIn(page, 'admin@bcs.demo');
  await go(page, '/admin?tab=fees');
  await page.getByLabel('On-demand ride ($ per rider)').fill('5');
  await go(page, '/fees');
  await expect(body(page)).toContainText('$5.00 per rider');
});
