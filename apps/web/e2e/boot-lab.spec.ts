/**
 * @fileoverview Boot Lab journey: a scenario run round-trips from the browser
 * through a real spawned probe process and back. Proves the run flow renders a
 * completed result panel with the machine-checked proof chip.
 * @module e2e/boot-lab
 */

import { test, expect } from '@playwright/test'

test('round-trips a boot lab run from the browser', async ({ page }) => {
  await page.goto('/dashboard/boot-lab')

  await expect(page.getByRole('heading', { name: 'Boot Lab' })).toBeVisible()
  await expect(page.getByText('Valid environment')).toBeVisible()

  // The first card is the "valid" scenario; running it spawns a real probe that
  // exits zero, so the result panel reports the expected-codes-matched proof.
  await page.getByRole('button', { name: 'Run scenario' }).first().click()

  await expect(page.getByText('expected codes matched')).toBeVisible()
})
