import { Page } from '@playwright/test'
import { PlaywrightHomePage } from './PlaywrightHomePage'
import { InstallationPage } from './InstallationPage'

// PageManager — the single place that builds and hands out every page object.
// Tests create ONE PageManager and reach any page through an accessor method,
// so specs read like sentences: pm.onHomePage().clickGetStarted().
export class PageManager {
  private readonly page: Page
  private readonly playwrightHomePage: PlaywrightHomePage
  private readonly installationPage: InstallationPage

  constructor(page: Page) {
    this.page = page
    this.playwrightHomePage = new PlaywrightHomePage(this.page)
    this.installationPage = new InstallationPage(this.page)
  }

  onHomePage(): PlaywrightHomePage {
    return this.playwrightHomePage
  }

  onInstallationPage(): InstallationPage {
    return this.installationPage
  }
}
