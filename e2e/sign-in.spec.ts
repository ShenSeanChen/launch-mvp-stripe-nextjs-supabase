import { test, expect } from '@playwright/test';

try {
  process.loadEnvFile('.env.local');
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}

const email = process.env.MOCKATOO_TEST_EMAIL;
const password = process.env.MOCKATOO_TEST_PASSWORD;

test('Sign in with Google reaches the mock provider', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Sign in with Google' }).click();
  await expect(page).toHaveURL(/^https:\/\/app\.mockatoo\.globalunderdog\.com\//);
  await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
});

test('Sign in with Google completes', async ({ page }) => {
  test.skip(!email || !password, 'Set MOCKATOO_TEST_EMAIL and MOCKATOO_TEST_PASSWORD to run the full sign-in test');

  await page.goto('/login');
  await page.getByRole('button', { name: 'Sign in with Google' }).click();
  await page.getByLabel('Email', { exact: true }).fill(email!);
  await page.getByLabel('Password', { exact: true }).fill(password!);
  await page.getByRole('button', { name: 'Log in with password' }).click();
  await page.getByRole('button', { name: 'Authorize', exact: true }).click();
  await expect(page).toHaveURL(/\/(dashboard|profile)/, { timeout: 30_000 });
  await page.goto('/profile');
  await expect(page.getByText(email!)).toBeVisible({ timeout: 30_000 });
});
