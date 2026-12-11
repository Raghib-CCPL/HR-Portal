import {defineConfig, devices} from '@playwright/test';

/* browser tests against the dev server; uses the Edge already installed on Windows, so no browser download is needed */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {baseURL: 'http://localhost:5180/', viewport: {width: 1366, height: 768}, trace: 'retain-on-failure'},
  projects: [{name: 'edge', use: {...devices['Desktop Edge'], channel: 'msedge', viewport: {width: 1366, height: 768}}}],
  webServer: {command: 'npx vite --port 5180 --strictPort', url: 'http://localhost:5180/', reuseExistingServer: true, timeout: 60_000},
});
