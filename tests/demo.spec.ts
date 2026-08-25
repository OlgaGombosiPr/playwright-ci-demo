import { test, expect } from '../src/fixtures/test'
import { Locator } from '@playwright/test'
import { PageManager } from '../src/pages/PageManager'
import { EXPECTED_HOME_TITLE, INSTALLATION_HEADING } from '../src/data/siteExpectations'
import { runSteps, FieldComparison } from '../src/utils/allureBugReport'

// Wait briefly for a locator to be visible; return a boolean for a comparison row
// (never throws, so a missing element becomes a reported FAIL, not a crash).
async function isSeen(locator: Locator): Promise<boolean> {
  return locator.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false)
}

// Soft-assert every comparison so ALL mismatches are reported together and the test
// genuinely fails, then hand the rows back to runSteps for the Allure bug report.
function checkAll(comparisons: FieldComparison[]): { comparisons: FieldComparison[] } {
  for (const c of comparisons) {
    expect.soft(c.passed, `${c.field} — expected ${c.expected}, got ${c.actual}`).toBeTruthy()
  }
  return { comparisons }
}

// Each test is expressed as named steps via runSteps: the spec reads like a
// plain-English test case, and on failure it produces the step-based Allure bug
// report (numbered steps + expected-vs-actual table + screenshot).
test.describe('Playwright home page and the Get Started journey', () => {

  test('the home page opens with the correct title, hero heading and Get Started button', async ({ page }, testInfo) => {
    const pm = new PageManager(page)
    await runSteps(testInfo, page, [
      {
        name: 'Open the Playwright home page',
        action: async () => { await pm.onHomePage().open() },
        expected: 'The home page loads',
        actualOnFail: 'The home page did not load',
      },
      {
        name: 'The page title contains "Playwright"',
        action: async () => {
          const title = await pm.onHomePage().getPageTitle()
          return checkAll([
            { field: 'Home page title', expected: 'contains "Playwright"', actual: title, passed: EXPECTED_HOME_TITLE.test(title) },
          ])
        },
      },
      {
        name: 'The hero heading and Get Started button are visible',
        action: async () => {
          const heroVisible = await isSeen(pm.onHomePage().heroHeading())
          const buttonVisible = await isSeen(pm.onHomePage().getStartedButton())
          return checkAll([
            { field: 'Hero heading visible', expected: 'visible', actual: heroVisible ? 'visible' : 'not visible', passed: heroVisible },
            { field: 'Get Started button visible', expected: 'visible', actual: buttonVisible ? 'visible' : 'not visible', passed: buttonVisible },
          ])
        },
      },
    ])
  })

  test('clicking Get Started opens the Installation guide', async ({ page }, testInfo) => {
    const pm = new PageManager(page)
    await runSteps(testInfo, page, [
      {
        name: 'Open the Playwright home page',
        action: async () => { await pm.onHomePage().open() },
      },
      {
        name: 'Click the Get Started button',
        action: async () => { await pm.onHomePage().clickGetStarted() },
        expected: 'The Get Started button is clickable',
        actualOnFail: 'Could not find or click the Get Started button',
      },
      {
        name: 'The Installation guide heading is shown',
        action: async () => {
          const seen = await isSeen(pm.onInstallationPage().pageHeading())
          const text = seen ? (await pm.onInstallationPage().pageHeading().textContent() ?? '').trim() : '(heading not found)'
          return checkAll([
            { field: 'Installation page heading', expected: INSTALLATION_HEADING, actual: text, passed: text === INSTALLATION_HEADING },
          ])
        },
      },
    ])
  })

  test('the Installation guide shows its key sections', async ({ page }, testInfo) => {
    const pm = new PageManager(page)
    await runSteps(testInfo, page, [
      {
        name: 'Open the Installation guide directly',
        action: async () => { await pm.onInstallationPage().open() },
      },
      {
        name: 'The key section headings are visible',
        action: async () => {
          const installing = await isSeen(pm.onInstallationPage().installingPlaywrightHeading())
          const systemReqs = await isSeen(pm.onInstallationPage().systemRequirementsHeading())
          return checkAll([
            { field: '"Installing Playwright" section', expected: 'visible', actual: installing ? 'visible' : 'not visible', passed: installing },
            { field: '"System requirements" section', expected: 'visible', actual: systemReqs ? 'visible' : 'not visible', passed: systemReqs },
          ])
        },
      },
    ])
  })

})
