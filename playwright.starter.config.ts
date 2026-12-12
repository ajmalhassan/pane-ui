import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4179";

export default defineConfig({
  testDir: "./tests/starter",
  outputDir: "test-results/starter",
  forbidOnly: !!process.env.CI,
  webServer: {
    command:
      "npm --prefix examples/vite run preview -- --port 4179 --strictPort",
    url: baseURL,
    reuseExistingServer: false,
  },
  use: {
    baseURL,
    contextOptions: { reducedMotion: "reduce" },
    trace: "retain-on-failure",
  },
});
