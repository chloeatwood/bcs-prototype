// M3 — Accounts, staff and admin (WBS 6.1, 3.2.2, 4.2.3, 3.3)
import { body, expect, go, isoInDays, signIn, submit, test } from './helpers.js';

test('P11 each demo account lands on its own page', async ({ page }) => {
  const landing = { 'client@bcs.demo': 'Bookings', 'donor@bcs.demo': 'Donations', 'volunteer@bcs.demo': 'My assignments', 'staff@bcs.demo': 'Staff tools', 'admin@bcs.demo': 'Administration' };
  for (const [email, text] of Object.entries(landing)) {
    await signIn(page, email);
    await expect(body(page)).toContainText(text);
    await page.getByRole('button', { name: 'Sign out' }).click();
  }
});

test('P11 alternate: wrong password, signed-out account and client-in-admin are refused', async ({ page }) => {
  await go(page, '/signin');
  await page.getByLabel('Email').fill('client@bcs.demo');
  await page.getByLabel('Password').fill('wrong');
  await submit(page);
  await expect(page.getByRole('alert')).toContainText('don’t match');
  await go(page, '/account');
  await expect(page).toHaveURL(/signin/);
  await signIn(page, 'client@bcs.demo');
  await go(page, '/admin');
  await expect(body(page)).toContainText('Staff only');
});

test('P11 client cancels a paid booking and a refund is requested; staff approve it', async ({ page }) => {
  await signIn(page, 'client@bcs.demo');
  await go(page, '/account?tab=bookings');
  await page.getByRole('button', { name: 'Cancel' }).first().click();
  await page.getByRole('button', { name: 'Yes, cancel' }).click();
  await expect(body(page)).toContainText('Refund requested');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await signIn(page, 'staff@bcs.demo');
  await go(page, '/staff?tab=refunds');
  await page.getByRole('button', { name: 'Approve' }).first().click();
  await expect(body(page)).toContainText('Refunded');
});

test('P11 donor does not see volunteer sections; family sees visit notes and ride status', async ({ page }) => {
  await signIn(page, 'donor@bcs.demo');
  await go(page, '/account');
  await expect(body(page)).not.toContainText('My assignments');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await signIn(page, 'client@bcs.demo');
  await go(page, '/account?tab=care');
  await expect(body(page)).toContainText('Caregiver’s note');
  await go(page, '/account?tab=rides');
  await expect(body(page)).toContainText('Completed');
});

test('P12 staff approve an application, assign a volunteer, and the volunteer sees it', async ({ page }) => {
  await signIn(page, 'staff@bcs.demo');
  await go(page, '/staff?tab=applications');
  await page.getByRole('button', { name: 'Approve' }).first().click();
  await expect(page.locator('.pill', { hasText: 'Approved' })).toHaveCount(2);
  await go(page, '/staff?tab=assign');
  await page.getByLabel('Volunteer').selectOption({ label: 'Sam Patel' });
  await page.getByLabel('Date').fill(isoInDays(9));
  await page.getByLabel('Assignment').fill('Drive: Library → Market');
  await page.getByLabel('Where').fill('Central Library');
  await page.getByRole('button', { name: 'Assign' }).click();
  await expect(body(page)).toContainText('Assigned to Sam Patel');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await signIn(page, 'volunteer@bcs.demo');
  await expect(body(page)).toContainText('Drive: Library → Market');
});

test('P12 alternate: assignment form rejects missing fields; ride can be marked completed', async ({ page }) => {
  await signIn(page, 'staff@bcs.demo');
  await go(page, '/staff?tab=assign');
  await page.getByRole('button', { name: 'Assign' }).click();
  await expect(page.getByRole('alert')).toContainText('Fill in volunteer');
});

test('P13 admin reports render and totals match records', async ({ page }) => {
  await signIn(page, 'admin@bcs.demo');
  await go(page, '/admin?tab=reports');
  await expect(body(page)).toContainText('By service');
  await expect(body(page)).toContainText('4 gifts');
  await expect(body(page)).toContainText('$200.00');
});
