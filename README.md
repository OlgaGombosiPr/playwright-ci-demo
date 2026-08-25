# playwright-ci-demo

A tiny Playwright + TypeScript project that runs automatically in **GitHub Actions** on every push.

A small, honest demonstration of a CI/CD pipeline: every push to `main` checks out the code,
installs dependencies and browsers, runs the Playwright tests on a clean Ubuntu machine, and
uploads the HTML report as an artifact.

## Run locally

```bash
npm install
npx playwright install
npx playwright test
```

## CI/CD

The workflow lives in `.github/workflows/playwright.yml`. It runs on GitHub's cloud runners,
so no local machine or VPN is involved. The green tick on the repo means the tests passed on
a fresh environment, not just on my laptop.
