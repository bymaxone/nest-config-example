/**
 * @fileoverview Shell journey: the dashboard chrome renders on the home route.
 * Proves the topbar wordmark and the grouped sidebar navigation are present, so
 * the app boots and the layout is wired before any page-specific data loads.
 * @module e2e/shell
 */

import { test, expect } from '@playwright/test'

test('renders the brand wordmark and sidebar navigation', async ({ page }) => {
  await page.goto('/dashboard')

  await expect(page.getByText('nest-config-example')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Boot Lab' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Mapping' })).toBeVisible()
})
