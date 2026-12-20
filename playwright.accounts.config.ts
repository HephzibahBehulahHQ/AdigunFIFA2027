import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/accounts-browser",
  timeout: 30000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3002",
    browserName: "chromium",
    screenshot: "off",
    trace: "off",
    video: "off",
  },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 3002 --strictPort",
    url: "http://127.0.0.1:3002",
    env: { VITE_PRODUCT_ACCOUNTS: "true" },
    reuseExistingServer: false,
  },
});
