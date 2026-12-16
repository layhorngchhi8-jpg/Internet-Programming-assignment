import { test, expect } from '@playwright/test';

// A finished example. Read it before Part A: page.goto, a locator, a web-first assertion.
test('the home page lists the upcoming events', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Git Workshop' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
});
