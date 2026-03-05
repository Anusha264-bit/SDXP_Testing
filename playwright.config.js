// @ts-check
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Use 1 worker so the slow app is not hit by multiple browsers at once
  workers: 1,
  reporter: 'html',

  use: {
    trace: 'on-first-retry',
  },

  projects: [
    // 🔐 AUTH (RUNS FIRST)
    {
      name: 'setup',
      testDir: './tests/auth',
      testMatch: /auth\.setup\.js/,
    },

    // 🧪 CHROMIUM
    {
      name: 'chromium',
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'storageState.json',
      },
    },

    // 🧪 FIREFOX
    {
      name: 'firefox',
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Firefox'],
        storageState: 'storageState.json',
      },
    },

    // 🧪 WEBKIT
    {
      name: 'webkit',
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Safari'],
        storageState: 'storageState.json',
      },
    },

    // Plant Events (Guddu) – runs without auth setup; does its own login
    {
      name: 'plant-events-guddu',
      testMatch: /plant-events-guddu\.smoke\.spec\.js/,
      use: {
        ...devices['Desktop Chrome'],
      },
    },

    // Despatch smoke tests – run without auth setup; do their own logins
    {
      name: 'despatch-no-setup',
      testMatch: /despatch-.*\.smoke\.spec\.js/i,
      use: {
        ...devices['Desktop Chrome'],
      },
    },

    // Load Curtailment – NCC + Power plant flow; does its own logins
    {
      name: 'load-curtailment',
      testMatch: /load-curtailment\.smoke\.spec\.js/i,
      use: {
        ...devices['Desktop Chrome'],
      },
    },

    // FTADL – NCC first+second notice, IPP acknowledge+compliance; does its own logins
    {
      name: 'ftadl',
      testMatch: /ftadl\.smoke\.spec\.js/i,
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],
});
