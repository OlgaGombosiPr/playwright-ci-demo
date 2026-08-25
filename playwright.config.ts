import { defineConfig, devices } from '@playwright/test'

// Minimal Playwright config for the CI/CD demo.
// The only CI-specific touches are the ones the official template uses:
//  - retries on CI (absorb the odd network blip)
//  - forbidOnly on CI (a stray test.only must fail the build, not pass quietly)
//  - the HTML report, which GitHub Actions uploads as an artifact
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'html',
  use: {
    baseURL: 'https://playwright.dev',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
})
