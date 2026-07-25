/**
 * @fileoverview Cookbook journey: the Testing Cookbook renders recipes sourced
 * from the repository's own spec files. Proves a recipe title and its source
 * file path render from live data rather than a bundled snippet.
 * @module e2e/cookbook
 */

import { test, expect } from '@playwright/test'

test('renders the testing cookbook recipes from real spec files', async ({ page }) => {
  await page.goto('/dashboard/testing')

  await expect(page.getByText('Build a service test with createTestConfig overrides')).toBeVisible()
  await expect(page.getByText('apps/api/src/access/access.service.spec.ts')).toBeVisible()
})
