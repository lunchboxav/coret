import { defineConfig, devices } from '@playwright/test';

// Runs against the production build, never the dev server, so dev-only
// traffic never mixes into the network checks.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
  },
  projects: [
    { name: 'chromium-pixel-7', use: { ...devices['Pixel 7'] } },
    { name: 'webkit-iphone-14', use: { ...devices['iPhone 14'] } },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    // Always a fresh build: a preview server left on 4173 would serve stale code.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
