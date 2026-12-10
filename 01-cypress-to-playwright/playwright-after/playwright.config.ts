import { defineConfig, devices } from '@playwright/test';
import { AUTH_FILE, BASE_URL } from './data/routes';
import './data/users'; // stops here, with a clear message, when the credentials are missing

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 4, // a public practice site: run in parallel, but stay polite
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  expect: { timeout: 10_000 }, // public site: slower than a local app
  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: BASE_URL,
    // The app uses data-test attributes; getByTestId() reads them
    // when there is no role or label to use.
    testIdAttribute: 'data-test',
    trace: 'on-first-retry',
    // Optional: run against an installed browser, e.g. PW_CHANNEL=chrome
    ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
  },

  projects: [
    // Replaces cy.session(): log in once, save the token, reuse it everywhere.
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: AUTH_FILE },
      dependencies: ['setup'],
    },
  ],
});
