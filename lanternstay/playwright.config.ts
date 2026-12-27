import fs from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const system = "/opt/pw-browsers/chromium"; // use a preinstalled browser when there is one
const launchOptions = fs.existsSync(system) ? { executablePath: system } : {};

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 10_000 },
  workers: 2,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, launchOptions, screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 }, launchOptions } },
    { name: "phone", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, launchOptions } },
  ],
  webServer: {
    // A fresh database for every run. Needs `npm run build` first.
    command: `node -e "for (const f of ['', '-wal', '-shm']) require('fs').rmSync('data/e2e.db' + f, { force: true })" && npm run db:seed && npm start -- -p ${PORT}`,
    url: `http://localhost:${PORT}/search`,
    env: { DATABASE_PATH: "data/e2e.db", SECURE_COOKIES: "false", NEXT_TELEMETRY_DISABLED: "1" },
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
