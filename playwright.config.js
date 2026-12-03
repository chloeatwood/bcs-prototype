// End-to-end checks run against the production build served by `vite preview`.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: process.env.BASE_URL || 'http://localhost:4173/', viewport: { width: 1440, height: 1000 } },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } } }],
  webServer: process.env.BASE_URL ? undefined : { command: 'npm run preview -- --port 4173 --strictPort', port: 4173, reuseExistingServer: true },
});
