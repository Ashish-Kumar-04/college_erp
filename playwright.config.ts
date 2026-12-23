import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:3099",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node node_modules/next/dist/bin/next start -p 3099",
    url: "http://127.0.0.1:3099/api/health/db",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
