// M2 — Service flows (WBS 1.2–1.4, 2.1, 2.2, 3.2.1, 4.1, 5.1, 5.2). One success + one alternate per use case.
import { body, expect, fillCheckout, go, isoInDays, pickDay, signIn, submit, test } from './helpers.js';

test('P4 success: catering menu and equipment add to the total', async ({ page }) => {
  await go(page, `/rooms/meeting/addons?date=${isoInDays(6)}&start=600&hours=2&guests=10&event=Other`);
  await page.getByRole('button', { name: 'Choose or edit menu' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: /Apply menu · \$40\.00/ }).click();
  await expect(page.locator('.card--summary')).toContainText('Tea & coffee service · 10 × $4.00');
});

test('P4 alternate: stock and catering lead time are enforced', async ({ page }) => {
  await go(page, `/rooms/hall/addons?date=${isoInDays(9)}&start=600&hours=2&guests=20&event=Other`);
  await expect(body(page)).toContainText('All units are already booked on this date');
  await go(page, `/rooms/meeting/addons?date=${isoInDays(1)}&start=600&hours=2&guests=4&event=Other`);
  await expect(page.getByRole('alert')).toContainText('Catering isn’t available');
});

test('P5 success: free class enrolment uses up a place', async ({ page }) => {
  await go(page, '/classes/spanish');
  await page.getByRole('checkbox', { name: /I understand classes/ }).check();
  await page.getByRole('button', { name: 'Reserve my free place' }).click();
  await expect(page.getByLabel('Card number')).toHaveCount(0);
  await fillCheckout(page);
  await submit(page);
  await expect(body(page)).toContainText('Your place is reserved');
  await go(page, '/classes');
  await expect(body(page)).toContainText('5 of 12 places left');
});

test('P5 alternate: full class offers the waitlist; paid class asks for payment', async ({ page }) => {
  await go(page, '/classes/knitting');
  await page.getByRole('checkbox', { name: /I understand classes/ }).check();
  await page.getByRole('button', { name: 'Join waitlist' }).click();
  await fillCheckout(page);
  await submit(page);
  await expect(body(page)).toContainText('on the waitlist');
  await go(page, '/classes/crafts');
  await page.getByRole('checkbox', { name: /I understand classes/ }).check();
  await page.getByRole('button', { name: /Continue to payment/ }).click();
  await expect(page.getByLabel('Card number')).toBeVisible();
});

test('P6 success: scheduled ride, fare paid online', async ({ page }) => {
  await go(page, '/transport/ride');
  await page.getByText('Schedule ahead').click();
  await pickDay(page, 2);
  await page.getByLabel('Pickup address').fill('24 Oak Street');
  await page.getByLabel('Destination').fill('Community Health Clinic');
  await page.getByLabel('Passengers').fill('2');
  await page.getByRole('button', { name: 'Find ride & review' }).click();
  await expect(body(page)).toContainText('$8.00');
  await fillCheckout(page);
  await submit(page);
  await expect(body(page)).toContainText('Your ride is reserved');
});

test('P6 alternate: missing route is rejected; a full shuttle run cannot be picked', async ({ page }) => {
  await go(page, '/transport/ride');
  await page.getByRole('button', { name: 'Find ride & review' }).click();
  await expect(body(page)).toContainText('Enter a destination.');
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  test.skip(tomorrow.getDay() === 0, 'No Sunday shuttle');
  await go(page, '/transport/shuttle');
  await page.locator(`.cal__day[aria-label^="${tomorrow.toDateString()}"]`).click();
  const noon = page.locator('tr').filter({ has: page.locator('td', { hasText: /^12:00 PM$/ }) });
  await expect(noon).toContainText('Full');
  await expect(noon.getByRole('button')).toBeDisabled();
});

test('P7 success: request home care and choose a caregiver', async ({ page }) => {
  await go(page, '/care/request');
  await pickDay(page, 3);
  await page.getByText('Companionship', { exact: true }).click();
  await page.getByLabel('Visit address').fill('24 Oak Street');
  await page.getByRole('button', { name: 'Find available caregivers' }).click();
  await expect(page.getByRole('button', { name: 'Select a caregiver' })).toBeDisabled();
  await page.getByText('Jordan Lee').click();
  await page.getByRole('button', { name: 'Continue to payment' }).click();
  await fillCheckout(page);
  await submit(page);
  await expect(body(page)).toContainText('Your home care visit is confirmed');
});

test('P7 alternate: a caregiver who is already booked cannot be chosen', async ({ page }) => {
  // Seed: Jordan Lee is booked 2–4 PM five days from today.
  await go(page, `/care/caregiver?date=${isoInDays(5)}&start=840&hours=2&tasks=household&address=1+Main`);
  await expect(page.getByRole('radio', { name: /Jordan Lee/ })).toBeDisabled();
  await go(page, '/care/request');
  await page.getByRole('button', { name: 'Find available caregivers' }).click();
  await expect(body(page)).toContainText('Choose at least one service.');
});

test('P8 success: anonymous gift with tax receipt', async ({ page }) => {
  await go(page, '/donate/amount?mode=anon');
  await page.getByLabel('Name on card').fill('A');
  await page.getByLabel('Card number').fill('4242424242424242');
  await page.getByLabel('Expiry').fill('1230');
  await page.getByLabel('Security code').fill('123');
  await page.getByLabel('Email for your receipt').fill('anon@example.com');
  await submit(page);
  await expect(body(page)).toContainText('Thank you for your gift');
  await expect(body(page)).toContainText('anonymous');
  await expect(body(page)).toContainText('No goods or services were provided');
});

test('P8 alternate: anonymous monthly and $0 gifts are blocked; donor gives monthly and sees history', async ({ page }) => {
  await go(page, '/donate/amount?mode=anon');
  await page.getByLabel('Frequency').selectOption('monthly');
  await page.getByLabel('Other amount (USD)').fill('0');
  await submit(page);
  await expect(body(page)).toContainText('Monthly gifts need a donor account');
  await expect(body(page)).toContainText('at least $1');
  await signIn(page, 'donor@bcs.demo');
  await go(page, '/donate/amount');
  await page.getByRole('button', { name: '$100' }).click();
  await page.getByLabel('Frequency').selectOption('monthly');
  await page.getByLabel('Card number').fill('4242424242424242');
  await page.getByLabel('Expiry').fill('1230');
  await page.getByLabel('Security code').fill('123');
  await submit(page);
  await expect(body(page)).toContainText('Thank you for your gift');
  await expect(body(page)).toContainText('Monthly (next charge in 1 month)');
  await go(page, '/donate/history');
  await expect(page.locator('tbody tr').first()).toContainText('$100.00');
  await page.getByLabel('Year').selectOption(String(new Date().getFullYear() - 1));
  await expect(page.locator('tbody tr')).toHaveCount(2);
});

for (const id of ['room-shuttle', 'classes-shuttle', 'event', 'care-transport']) {
  test(`P9 success: ${id} package books in one checkout`, async ({ page }) => {
    await go(page, `/packages/${id}`);
    if (id === 'room-shuttle') await pickDay(page, 6);
    if (id === 'event') {
      await page.getByRole('button', { name: 'Weddings and receptions' }).click();
      await pickDay(page, 10);
    }
    if (id === 'care-transport') {
      await pickDay(page, 4);
      await page.getByText('Robin Davis').click();
      await page.getByLabel('Visit address').fill('24 Oak Street');
      await page.getByLabel('Appointment at').fill('Community Health Clinic');
      await page.getByRole('button', { name: /^\d+:\d+ (AM|PM)$/ }).first().click();
    }
    await page.getByRole('button', { name: /Review package/ }).click();
    await expect(body(page)).toContainText('Review & reserve your package');
    await fillCheckout(page);
    await submit(page);
    await expect(body(page)).toContainText('Your package is reserved');
  });
}

test('P9 alternate: event package rejects a venue conflict', async ({ page }) => {
  await go(page, '/packages/event');
  await page.locator(`.cal__day[aria-label^="${new Date(`${isoInDays(9)}T12:00`).toDateString()}"]`).click();
  await page.getByLabel('Start').selectOption(String(16 * 60));
  await expect(page.getByRole('alert')).toContainText('Already booked');
});

test('P10 success + alternate: teaching application needs consent, then is received', async ({ page }) => {
  await go(page, '/volunteer/teach');
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(body(page)).toContainText('Your consent is required to apply.');
  await page.getByLabel('Full name').fill('Vic Vol');
  await page.getByLabel('Email').fill('vic@example.com');
  await page.getByLabel('Phone').fill('5155550999');
  await page.getByRole('button', { name: 'Mon' }).click();
  await page.getByLabel('Class name').fill('Guitar basics');
  await page.getByLabel('Class description').fill('Strumming, chords and three easy songs.');
  await page.getByLabel('Qualifications & experience').fill('Played for 15 years.');
  await page.getByRole('checkbox', { name: /reference and suitability/ }).check();
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(body(page)).toContainText('Your volunteer request has been received');
});
