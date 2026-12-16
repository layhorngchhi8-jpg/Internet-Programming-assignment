import { test, expect } from '@playwright/test';

// A1: record this test with codegen, paste it here, then clean it up.
//   Terminal 1: npm run test:ui          (starts the API and the web app, keep it open)
//   Terminal 2: npm run codegen
// In the codegen browser: search for "party", open the Welcome Party.
// Then: remove the steps you do not need, and add assertions (codegen records no checks):
// one card is shown, the event page's heading is "Welcome Party", the location is shown.
test('A1: searching for "party" shows only the Welcome Party', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox', { name: 'Search' }).fill('party');

  await expect(page.getByRole('article')).toHaveCount(1);
  await page.getByRole('link', { name: 'Welcome Party' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome Party');
  await expect(page.getByText('Student Hall')).toBeVisible();
});
