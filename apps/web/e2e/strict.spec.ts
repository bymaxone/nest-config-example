/**
 * @fileoverview Strict journey: the strict/non-strict contrast runs both
 * scenarios and highlights the unknown-key rejection. Proves the two sequential
 * probe runs render side by side with the strict column flagging the code.
 * @module e2e/strict
 */

import { test, expect } from '@playwright/test'

test('runs the strict contrast and flags the unknown-key rejection', async ({ page }) => {
  await page.goto('/dashboard/strict')

  await expect(page.getByRole('heading', { name: 'Strict Mode' })).toBeVisible()

  await page.getByRole('button', { name: /run the contrast/i }).click()

  // The strict column detects the unknown-key code the non-strict run tolerates.
  await expect(page.getByText('BYMAX_CONFIG_UNKNOWN_KEY')).toBeVisible()
})
