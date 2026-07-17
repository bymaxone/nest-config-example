/**
 * @fileoverview Runtime resolution tests for the `./testing` subpath of
 * `@bymax-one/nest-config`. Both published test helpers must load through the
 * package `exports` map, proving the test-tier entry point is wired for the
 * suites that later phases build on. `reflect-metadata` is imported first
 * because loading the package evaluates NestJS decorators at module init.
 * @layer probe
 */

import 'reflect-metadata'

import { describe, expect, it } from '@jest/globals'

import { configTestingModule, createTestConfig } from '@bymax-one/nest-config/testing'

describe('@bymax-one/nest-config/testing subpath resolution', () => {
  it('resolves createTestConfig as a callable helper', () => {
    /**
     * Published-export scenario. The `./testing` map must expose
     * `createTestConfig`; downstream suites depend on it to synthesize validated
     * configurations, so a broken subpath must surface here as a hard failure.
     */
    expect(typeof createTestConfig).toBe('function')
  })

  it('resolves configTestingModule as a callable helper', () => {
    /**
     * Published-export scenario. The `./testing` map must also expose
     * `configTestingModule` for Nest `TestingModule` graphs, proving the second
     * test-tier entry point resolves through the same subpath.
     */
    expect(typeof configTestingModule).toBe('function')
  })
})
