import { defineConfig, devices } from "@playwright/test";

// Chromium runs the whole suite (the pull-request gate). Firefox, WebKit and an iPhone-class WebKit
// run only the compact @xbrowser smoke suite in tests/xbrowser.spec.ts: the rest is tuned on Chromium.
// See docs/CROSS_BROWSER.md. Local runs: `npm run test:xbrowser`.
const onCI = !!process.env.CI;
const smoke = /@xbrowser/;

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  forbidOnly: onCI,
  use: {
    baseURL: "http://127.0.0.1:4321",
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4321 --ignore-lock",
    url: "http://127.0.0.1:4321",
    reuseExistingServer: !onCI,
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    {
      name: "firefox",
      grep: smoke,
      retries: onCI ? 1 : 0,
      use: {
        ...devices["Desktop Firefox"],
        trace: "on-first-retry",
        screenshot: "only-on-failure",
      },
    },
    {
      name: "webkit",
      grep: smoke,
      retries: onCI ? 1 : 0,
      use: { ...devices["Desktop Safari"], trace: "on-first-retry", screenshot: "only-on-failure" },
    },
    {
      name: "mobile-webkit",
      grep: smoke,
      retries: onCI ? 1 : 0,
      use: { ...devices["iPhone 15"], trace: "on-first-retry", screenshot: "only-on-failure" },
    },
  ],
});
