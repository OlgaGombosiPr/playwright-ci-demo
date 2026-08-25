import { test, expect } from '@playwright/test'
import { PageManager } from '../src/pages/PageManager'
import { EXPECTED_HOME_TITLE, INSTALLATION_HEADING } from '../src/data/siteExpectations'

// Specs compose Page Object methods (via PageManager) + test data + assertions
// only. No direct page.locator / getByRole / click calls live here, so each test
// reads like a plain-English description of the user journey.
test.describe('Playwright home page and the Get Started journey', () => {

  test('the home page opens with the correct title, hero heading and Get Started button', async ({ page }) => {
    const pm = new PageManager(page)
    await pm.onHomePage().open()
    expect(await pm.onHomePage().getPageTitle()).toMatch(EXPECTED_HOME_TITLE)
    await expect(pm.onHomePage().heroHeading()).toBeVisible()
    await expect(pm.onHomePage().getStartedButton()).toBeVisible()
  })

  test('clicking Get Started opens the Installation guide', async ({ page }) => {
    const pm = new PageManager(page)
    await pm.onHomePage().open()
    await pm.onHomePage().clickGetStarted()
    await expect(pm.onInstallationPage().pageHeading()).toHaveText(INSTALLATION_HEADING)
  })

  test('the Installation guide shows its key sections', async ({ page }) => {
    const pm = new PageManager(page)
    await pm.onInstallationPage().open()
    await expect(pm.onInstallationPage().installingPlaywrightHeading()).toBeVisible()
    await expect(pm.onInstallationPage().systemRequirementsHeading()).toBeVisible()
  })

})
