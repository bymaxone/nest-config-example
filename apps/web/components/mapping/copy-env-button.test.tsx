/**
 * @fileoverview Unit tests for the `CopyEnvButton` component.
 *
 * Verifies a successful clipboard write raises a success toast and a rejected
 * write raises an error toast. `sonner`'s toast is mocked and the clipboard API
 * is stubbed per test.
 *
 * @module components/mapping/copy-env-button.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock('sonner', () => ({
  toast: toastMock,
}))

import { CopyEnvButton } from './copy-env-button.js'
import type { MappingRow } from '@/lib/api-client'

const ROWS: readonly MappingRow[] = [
  {
    path: 'server.port',
    variable: 'SERVER_PORT',
    type: 'number',
    hasDefault: true,
    optional: false,
    overridden: false,
  },
]

/** The pristine `navigator.clipboard` descriptor, captured before any stub. */
const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')

/** Install a clipboard stub whose writeText resolves or rejects as given. */
function stubClipboard(writeText: () => Promise<void>): void {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn(writeText) },
  })
}

describe('CopyEnvButton', () => {
  afterEach(() => {
    // Restore the pristine clipboard so the stub never leaks into other jsdom
    // tests and makes them order-dependent.
    if (originalClipboard) {
      Object.defineProperty(navigator, 'clipboard', originalClipboard)
    } else {
      Reflect.deleteProperty(navigator, 'clipboard')
    }
  })

  it('raises a success toast after copying the .env skeleton', async () => {
    // Scenario: the clipboard write succeeds.
    // Protects: the try branch and the success toast.
    toastMock.success.mockClear()
    stubClipboard(() => Promise.resolve())
    render(<CopyEnvButton rows={ROWS} />)

    fireEvent.click(screen.getByRole('button', { name: /copy as \.env/i }))

    await waitFor(() => expect(toastMock.success).toHaveBeenCalledTimes(1))
  })

  it('raises an error toast when the clipboard write is rejected', async () => {
    // Scenario: the clipboard write is blocked and rejects.
    // Protects: the catch branch and the error toast.
    toastMock.error.mockClear()
    stubClipboard(() => Promise.reject(new Error('denied')))
    render(<CopyEnvButton rows={ROWS} />)

    fireEvent.click(screen.getByRole('button', { name: /copy as \.env/i }))

    await waitFor(() => expect(toastMock.error).toHaveBeenCalledTimes(1))
  })
})
