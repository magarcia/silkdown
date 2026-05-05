import { defineConfig } from "@playwright/test";
import { getPlaywrightReporter } from "./vite.shared";

const HARNESS_URL = "http://localhost:4174";
const EXAMPLE_URL = "http://localhost:5173";
const COVERAGE = process.env.COVERAGE === "1";
const webServerEnv = COVERAGE ? { COVERAGE: "1" } : undefined;

export default defineConfig({
  testDir: "./e2e",
  testMatch: /.*\.spec\.ts/,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: getPlaywrightReporter(),
  globalTeardown: "./e2e/global-teardown.ts",
  use: {
    baseURL: HARNESS_URL,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium" }],
  webServer: [
    {
      command: "pnpm --filter @silkdown/e2e-harness dev",
      url: HARNESS_URL,
      reuseExistingServer: !process.env.CI,
      stdout: "pipe",
      stderr: "pipe",
      timeout: 120_000,
      env: webServerEnv,
    },
    {
      command: "pnpm --filter @silkdown/example-vite-react dev",
      url: EXAMPLE_URL,
      reuseExistingServer: !process.env.CI,
      stdout: "pipe",
      stderr: "pipe",
      timeout: 120_000,
      env: webServerEnv,
    },
  ],
});
