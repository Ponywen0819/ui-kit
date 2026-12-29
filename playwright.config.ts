import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:5199'

export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { ...devices['Pixel 7'], channel: 'chrome', baseURL: url },
  webServer: { command: 'vite e2e --port 5199 --strictPort', url },
})
