import { defineConfig, devices } from "@playwright/test";

// Hero tests run against the production build (next build + next start on port 3100).
// Browser: the installed Microsoft Edge (Chromium) by default, so no browser download is needed.
// After `npx playwright install chromium`, run with PW_CHANNEL=chromium to use Playwright's own build.
const channel = process.env.PW_CHANNEL ?? "msedge";
const PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1440, height: 900 },
    ...(channel === "chromium" ? {} : { channel }),
  },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
