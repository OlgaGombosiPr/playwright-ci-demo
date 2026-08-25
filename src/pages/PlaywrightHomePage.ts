import { Page, Locator } from '@playwright/test'

// Page Object for the Playwright home page (https://playwright.dev/).
// Single source of truth for every locator and interaction on the home page:
// each one appears here exactly once, so a UI change is fixed in one place.
export class PlaywrightHomePage {
  private readonly page: Page

  // getByRole first — matches how a user / screen reader sees the elements.
  private readonly heroHeadingLocator: Locator       // the big level-1 hero heading
  private readonly getStartedButtonLocator: Locator  // the "Get started" call-to-action

  constructor(page: Page) {
    this.page = page
    this.heroHeadingLocator = page.getByRole('heading', { level: 1 })
    this.getStartedButtonLocator = page.getByRole('link', { name: 'Get startedX' })
  }

  // Open the Playwright home page.
  async open(): Promise<void> {
    await this.page.goto('/')
  }

  // Read the browser tab title (reading a value is a POM method too).
  async getPageTitle(): Promise<string> {
    return this.page.title()
  }

  // The hero heading, exposed for the spec to assert on.
  heroHeading(): Locator {
    return this.heroHeadingLocator
  }

  // The "Get started" button, exposed for the spec to assert on.
  getStartedButton(): Locator {
    return this.getStartedButtonLocator
  }

  // Click "Get started" to open the Installation guide.
  async clickGetStarted(): Promise<void> {
    await this.getStartedButtonLocator.click()
  }
}
