/**
 * Unit tests for the Boot Lab error types.
 *
 * Layer: unit.
 * Goal: prove the busy error carries its fixed value-free message and its own
 * name, so the service's 409 mapping surfaces a stable, recognizable reason.
 * Mocks: none.
 */

import { describe, expect, it } from '@jest/globals'

import { BootLabBusyError } from './boot-lab.errors.js'

describe('BootLabBusyError', () => {
  it('carries the fixed busy message and its own error name', () => {
    /**
     * Identity scenario. The busy error must report the exact in-progress
     * message and a distinct name, so the runner's single-flight rejection is
     * recognizable when it is remapped to a 409.
     */
    const error = new BootLabBusyError()

    expect(error).toBeInstanceOf(Error)
    expect(error.message).toBe('a probe run is already in progress')
    expect(error.name).toBe('BootLabBusyError')
  })
})
