import { defineConfig } from "@playwright/test";

const external = process.env.NEXT_CONSUMER_URL;
const baseURL =
  external ?? "http://127.0.0.1:" + (process.env.NEXT_CONSUMER_PORT || "4197");

export default defineConfig({
  testDir: "./tests/next",
  outputDir: "test-results/next",
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  webServer: external
    ? undefined
    : {
        command: "npm run example:next",
        url: baseURL,
        timeout: 240_000,
        reuseExistingServer: false,
        gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
      },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    contextOptions: { reducedMotion: "reduce" },
  },
});
