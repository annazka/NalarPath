import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 18000,
  expect: { timeout: 3500 },
  use: {
    channel: process.platform === "win32" ? "msedge" : undefined,
    baseURL: "http://127.0.0.1:4182",
  },
  webServer: {
    command: "npm run start -- -H 127.0.0.1 -p 4182",
    url: "http://127.0.0.1:4182",
    reuseExistingServer: true,
  },
});

