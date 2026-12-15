import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  workers: 1,
  retries: 0,
  use: { trace: "retain-on-failure" },
  projects: [
    {
      name: "desktop",
      testMatch: "**/desktop.spec.ts",
      use: { ...devices["Desktop Chrome"], baseURL: "http://127.0.0.1:4174" },
    },
    {
      name: "mobile",
      testMatch: "**/mobile.spec.ts",
      use: { ...devices["Pixel 7"], baseURL: "http://127.0.0.1:4174" },
    },
    {
      name: "production",
      testMatch: "**/production.spec.ts",
      use: {
        ...devices["Desktop Chrome"],
        baseURL: "http://127.0.0.1:4175/prototipo/",
      },
    },
  ],
  webServer: [
    {
      command: "npm run dev -- --host 127.0.0.1 --port 4174 --strictPort",
      url: "http://127.0.0.1:4174",
      reuseExistingServer: false,
    },
    {
      command:
        "npm run preview -- --host 127.0.0.1 --port 4175 --strictPort --base=/prototipo/ --outDir .vite/playwright-build",
      url: "http://127.0.0.1:4175/prototipo/",
      reuseExistingServer: false,
    },
  ],
});
