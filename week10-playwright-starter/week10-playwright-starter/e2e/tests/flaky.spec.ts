import { test, expect } from '../fixtures';
import { STATE } from '../test-env';

// Part F: these 4 tests fail. The app is fine: each test is wrong.
// Find why (read the error, open the trace), fix the TEST, and write one line
// above it saying what was wrong. Do not change the app.

test.describe('as organiser', () => {
  test.use({ storageState: STATE.organiser });

  test('F1: booking opens My bookings', async ({ page, createEvent }) => {
    const event = await createEvent({ capacity: 5 });
    await page.goto(`/events/${event.id}`);
    await page.getByLabel('Seats').fill('1');
    await page.getByRole('button', { name: 'Book' }).click();
    // Fix: page.url() is synchronous and checks before navigation finishes; use the auto-retrying toHaveURL assertion.
    await expect(page).toHaveURL('/my-bookings');
  });

  test('F3: cancelling a booking', async ({ page, createEvent, organiserApi }) => {
    const event = await createEvent({ capacity: 5 });
    await organiserApi.post(`/events/${event.id}/bookings`, { data: { seats: 1 } });

    await page.goto('/my-bookings');
    const row = page.getByRole('listitem').filter({ hasText: event.title });
    // Fix: Cancel triggers a confirm() dialog that Playwright auto-dismisses; accept it before clicking.
    page.once('dialog', (d) => d.accept());
    await row.getByRole('button', { name: 'Cancel' }).click();
    await expect(row).toBeHidden();
  });

  test('F4: creating an event', async ({ page }) => {
    await page.goto('/events/new');
    await page.getByLabel('Title').fill(`Hack Day ${Date.now()}`);
    // Fix: the hardcoded date 2026-11-20T10:00 is in the past and fails validation; compute a future date.
    await page.getByLabel('Starts at').fill(`${new Date().getFullYear() + 1}-11-20T10:00`);
    await page.getByLabel('Location').fill('Lab 3');
    await page.getByRole('button', { name: 'Create event' }).click();
    await expect(page).toHaveURL(/\/events\/\d+$/);
  });
});

test('F2: opening the Git Workshop', async ({ page }) => {
  await page.goto('/');
  // Fix: getByText('Workshop') matched 4 elements (strict mode violation); target the exact link by role and name.
  await page.getByRole('link', { name: 'Git Workshop' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Git Workshop');
});
