import { test as base, expect } from '@playwright/test'
import { attachBugReportOnFailure } from '../utils/allureBugReport'

// A custom `test` that AUTOMATICALLY attaches the step-based Allure bug report
// after any failed test — so specs never need to repeat an afterEach hook.
//
// How it works:
//  - A fixture function runs its setup, hands control to the test via `await use()`,
//    then runs its teardown (the code after use()) once the test finishes.
//  - `{ auto: true }` makes it run for EVERY test without the test having to request it.
//  - It depends on `page`, so during teardown the page is still alive for a screenshot.
export const test = base.extend<{ autoBugReport: void }>({
  autoBugReport: [async ({ page }, use, testInfo) => {
    await use()                                     // run the test
    await attachBugReportOnFailure(testInfo, page)  // teardown: fires after each test
  }, { auto: true }],
})

// Re-export expect so specs import both from one place: `from '../src/fixtures/test'`.
export { expect }
