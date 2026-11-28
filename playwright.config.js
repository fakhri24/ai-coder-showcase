import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
    channel: "chrome",
    trace: "on-first-retry",
  },
  webServer: {
    command: "node ./scripts/dev-server.mjs --port=4173 --no-reload",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
  },
});
