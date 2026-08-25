import { test, expect } from '@playwright/test'

// Two small, stable tests against the public Playwright site.
// They exist to prove the CI/CD pipeline works end to end, not to test the site.

test('home page has the expected title', async ({ page }) => {
  await page.goto('/')
  // The tab title contains "Playwright"
  await expect(page).toHaveTitle(/Playwright/)
})

test('Get started link opens the installation page', async ({ page }) => {
  await page.goto('/')
  // Click the "Get started" link and confirm we land on the Installation heading
  await page.getByRole('link', { name: 'Get started' }).click()
  await expect(page.getByRole('heading', { name: 'Installation' })).toBeVisible()
})
