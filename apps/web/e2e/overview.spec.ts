/**
 * @fileoverview Overview journey: the home page populates from live API data.
 * Proves the environment table and the masked configuration tree render real
 * values fetched over HTTP, including the legacy-named database variable.
 * @module e2e/overview
 */

import { test, expect } from '@playwright/test'

test('populates the overview with live configuration', async ({ page }) => {
  await page.goto('/dashboard')

  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
  await expect(page.getByText('SERVER_PORT')).toBeVisible()
  await expect(page.getByText('DB_CONNECTION_STRING')).toBeVisible()
  // The masked secret proves the tree endpoint applied the app's display masking.
  await expect(page.getByText('********').first()).toBeVisible()
})
