import { Page, Locator } from '@playwright/test'

// Page Object for the Installation guide (https://playwright.dev/docs/intro),
// the page the user lands on after clicking "Get started" on the home page.
// Single source of truth for every locator and interaction on this page.
export class InstallationPage {
  private readonly page: Page

  private readonly pageHeadingLocator: Locator               // H1 "Installation"
  private readonly installingPlaywrightHeadingLocator: Locator  // H2 "Installing Playwright"
  private readonly systemRequirementsHeadingLocator: Locator    // H2 "System requirements"

  constructor(page: Page) {
    this.page = page
    this.pageHeadingLocator = page.getByRole('heading', { name: 'Installation', level: 1 })
    this.installingPlaywrightHeadingLocator = page.getByRole('heading', { name: 'Installing Playwright' })
    this.systemRequirementsHeadingLocator = page.getByRole('heading', { name: 'System requirements' })
  }

  // Open the Installation guide directly (without going through the home page).
  async open(): Promise<void> {
    await this.page.goto('/docs/intro')
  }

  // Read the browser tab title.
  async getPageTitle(): Promise<string> {
    return this.page.title()
  }

  // The page's main "Installation" heading, exposed for the spec to assert on.
  pageHeading(): Locator {
    return this.pageHeadingLocator
  }

  // The "Installing Playwright" section heading.
  installingPlaywrightHeading(): Locator {
    return this.installingPlaywrightHeadingLocator
  }

  // The "System requirements" section heading.
  systemRequirementsHeading(): Locator {
    return this.systemRequirementsHeadingLocator
  }
}
