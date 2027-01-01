import { tmpdir } from "node:os";
import { join } from "node:path";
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
    // Always a fresh server on a throwaway SQLite file, never data/ or Neon.
    reuseExistingServer: false,
    env: {
      NALAR_DATA_DIR: join(tmpdir(), "nalarpath-test-" + process.pid),
      DATABASE_URL: "",
      POSTGRES_URL: "",
    },
  },
});
