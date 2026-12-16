import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { STATE, users } from '../test-env';

test.describe('logged out', () => {
  test('C1: an empty form shows errors and sends nothing', async ({ page }) => {
    const authRequests: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/auth/')) authRequests.push(req.url());
    });

    const login = new LoginPage(page);
    await login.goto();
    await login.submit.click();

    await expect(page.getByText('Enter a valid email address.')).toBeVisible();
    await expect(page.getByText('Enter your password.')).toBeVisible();
    expect(authRequests).toEqual([]);
  });

  test('C2: a wrong password shows the API error', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.logIn(users.student.email, 'wrong-password');

    await expect(login.error).toContainText('Invalid email or password');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('C3: a new student creates an account and is logged in', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await page.getByRole('button', { name: 'No account yet? Create one' }).click();

    const email = `lina.${Date.now()}-${Math.floor(Math.random() * 1000)}@example.edu`;
    await page.getByLabel('Name').fill('Lina');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill('password123');
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL('/');
    await expect(page.getByRole('banner')).toContainText('Lina');
    await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
  });
});

test.describe('logged in as a student', () => {
  // Needs C5 (the student's saved state)
  test.use({ storageState: STATE.student });

  test('C4: a student who opens /events/new is sent back with a notice', async ({ page }) => {
    await page.goto('/events/new');

    await expect(page).toHaveURL('/?denied=1');
    await expect(page.getByRole('alert')).toContainText('Only organisers can create events.');
    await expect(page.getByRole('link', { name: 'New event' })).toBeHidden();
  });

  test('C6: logging out hides the private pages', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Log out' }).click();

    await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'My bookings' })).toBeHidden();

    await page.goto('/my-bookings');
    await expect(page).toHaveURL('/login?redirect=/my-bookings');
  });
});
