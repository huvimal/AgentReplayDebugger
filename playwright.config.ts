import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:4326', launchOptions: process.env.CHROME ? { executablePath: process.env.CHROME } : {} },
  webServer: { command: 'npx vite preview --port 4326 --strictPort', url: 'http://localhost:4326', reuseExistingServer: !process.env.CI },
})
