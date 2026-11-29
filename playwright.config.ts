import { defineConfig, devices } from "@playwright/test";

// End-to-end checks against the production build: npm run test:e2e
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:4173", trace: "off" },
  webServer: {
    command: "npm run build && npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 1100 } }, testIgnore: /phone/ },
    { name: "phone", use: { ...devices["iPhone 13"], browserName: "chromium" }, testMatch: /phone/ },
  ],
});
