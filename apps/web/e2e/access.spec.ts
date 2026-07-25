/**
 * @fileoverview Access journey: the deep-freeze mutation probe surfaces the
 * caught runtime error. Proves the Access Playground can trigger the probe and
 * render the returned TypeError, the runtime immutability proof.
 * @module e2e/access
 */

import { test, expect } from '@playwright/test'

test('renders the caught TypeError from the mutation probe', async ({ page }) => {
  await page.goto('/dashboard/access')

  await expect(page.getByRole('heading', { name: 'Access Playground' })).toBeVisible()

  await page.getByRole('button', { name: /attempt mutation/i }).click()

  await expect(page.getByText('TypeError')).toBeVisible()
})
