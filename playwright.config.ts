import { defineConfig, devices } from '@playwright/test'

// Minimal Playwright config for the CI/CD demo.
// The only CI-specific touches are the ones the official template uses:
//  - retries on CI (absorb the odd network blip)
//  - forbidOnly on CI (a stray test.only must fail the build, not pass quietly)
//  - Allure reporting (same as the CAM framework): 'allure-playwright' writes raw
//    results to allure-results/, which the CI job turns into an HTML report.
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [
    ['list'],
    ['allure-playwright'],
  ],
  use: {
    baseURL: 'https://playwright.dev',
    // Capture rich failure evidence so the heal-selector and triage-failures
    // skills can read it later in a Claude Code session (no API calls needed):
    //  - trace: a full step-by-step recording kept for any failed test
    //  - screenshot: a picture at the moment of failure
    // Playwright also writes error-context.md (the DOM/ARIA snapshot at failure)
    // automatically — that is what heal-selector reads to find the new locator.
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
})
