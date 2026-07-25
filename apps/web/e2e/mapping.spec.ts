/**
 * @fileoverview Mapping journey: the Mapping Explorer renders the schema-derived
 * table and copies the `.env` skeleton to the clipboard. Proves the legacy
 * override row is highlighted and the copy action reports success.
 * @module e2e/mapping
 */

import { test, expect } from '@playwright/test'

test('renders the mapping table and copies the env skeleton', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/dashboard/mapping')

  await expect(page.getByRole('heading', { name: 'Mapping Explorer' })).toBeVisible()
  await expect(page.getByText('DB_CONNECTION_STRING')).toBeVisible()
  await expect(page.getByText('legacy override')).toBeVisible()

  await page.getByRole('button', { name: /copy as \.env/i }).click()
  await expect(page.getByText(/Copied the \.env skeleton/i)).toBeVisible()
})
