import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
export default defineConfig({
  ...base,
  testDir: "./tests/live",
  timeout: 180000,
  expect: { timeout: 30000 },
  webServer: undefined,
  use: {
    ...base.use,
    baseURL:
      process.env.TEST_BASE_URL ||
      "https://adigunfifa2027.hephzibahbehulah.com",
  },
});
