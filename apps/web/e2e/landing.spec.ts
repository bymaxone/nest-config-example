/**
 * @fileoverview Landing journey: the public entry point at `/`. Proves the hero
 * and the feature grid render, that the dashboard chrome is absent on the
 * landing route, and that the primary call to action lands on the dashboard
 * inside that chrome.
 * @module e2e/landing
 */

import { test, expect } from '@playwright/test'

test('renders the landing hero without the dashboard chrome', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'nest-config-example', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Feature coverage' })).toBeVisible()
  await expect(page.getByText('Fail-fast at boot')).toBeVisible()

  // The sidebar belongs to the /dashboard segment layout, so none of its
  // navigation links exist on the landing route.
  await expect(page.getByRole('link', { name: 'Boot Lab' })).toHaveCount(0)
})

test('walks the primary call to action into the dashboard', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('link', { name: 'Open the dashboard' }).first().click()

  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Boot Lab' })).toBeVisible()
})
