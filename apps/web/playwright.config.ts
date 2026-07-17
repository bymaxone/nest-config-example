/**
 * @fileoverview Playwright configuration for the dashboard journeys.
 *
 * Self-contained and isolated from the dev environment: the `webServer` entries
 * bring the whole stack up before the journeys run, each gated on its readiness
 * URL. The API entry boots the NestJS service (which validates its own
 * configuration from `.env.example` and can spawn real probe processes), gated
 * on `/health`; the web entry starts the dashboard, gated on its root URL.
 * `reuseExistingServer` reattaches to anything already up, so a running dev
 * stack, or the CI workflow's pre-booted servers, is reused instead of
 * double-started. Override the targets with `PLAYWRIGHT_BASE_URL` /
 * `PLAYWRIGHT_API_URL` to point the journeys at an already-running stack.
 *
 * @module playwright.config
 */
import { fileURLToPath } from 'node:url'

import { defineConfig, devices } from '@playwright/test'

/** The dashboard origin the journeys drive. */
const WEB_URL = process.env['PLAYWRIGHT_BASE_URL'] ?? 'http://localhost:3000'

/** The API origin the dashboard reads from, gated on its health endpoint. */
const API_URL = process.env['PLAYWRIGHT_API_URL'] ?? 'http://localhost:3001'

/** Repo root, so the `pnpm` workspace-filter commands resolve from there. */
const ROOT = fileURLToPath(new URL('../../', import.meta.url))

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env['CI']),
  retries: process.env['CI'] !== undefined ? 1 : 0,
  reporter: [['line']],
  use: {
    baseURL: WEB_URL,
    trace: 'on-first-retry',
  },
  // Each service is gated on its readiness URL. The API bring-up is generous on
  // time because a cold `tsc` build plus Nest boot is slow. `cwd: ROOT` runs the
  // `pnpm` workspace commands from the repo root.
  webServer: [
    {
      command: 'pnpm --filter @nest-config-example/api run dev',
      url: `${API_URL}/health`,
      cwd: ROOT,
      reuseExistingServer: true,
      timeout: 180_000,
    },
    {
      command: 'pnpm --filter @nest-config-example/web run dev',
      url: WEB_URL,
      cwd: ROOT,
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
