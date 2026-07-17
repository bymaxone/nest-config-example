/**
 * @fileoverview CommonJS resolution smoke for `@bymax-one/nest-config`. The
 * package ships a dual ESM plus CJS build; this suite forces the `require`
 * condition of the `exports` map through `createRequire` and asserts both
 * subpaths load their CommonJS artifact and expose the same named values a
 * CommonJS consumer relies on. `reflect-metadata` is imported first because
 * requiring the package evaluates NestJS decorators at module init.
 * @layer probe
 */

import 'reflect-metadata'

import { createRequire } from 'node:module'

import { describe, expect, it } from '@jest/globals'

const requireModule = createRequire(import.meta.url)

describe('@bymax-one/nest-config CommonJS resolution', () => {
  it('loads the server subpath through the require condition', () => {
    /**
     * Dual-build scenario. `require('@bymax-one/nest-config')` must resolve the
     * CJS artifact and expose the runtime values (module, accessor, schema
     * factory, error) that a CommonJS consumer imports.
     */
    const main = requireModule('@bymax-one/nest-config') as Record<string, unknown>

    expect(typeof main.defineEnv).toBe('function')
    expect(typeof main.BymaxConfigModule).toBe('function')
    expect(typeof main.ConfigService).toBe('function')
    expect(typeof main.BymaxConfigValidationError).toBe('function')
  })

  it('loads the testing subpath through the require condition', () => {
    /**
     * Dual-build scenario. The `./testing` map must resolve its CJS artifact so
     * a CommonJS test setup can synthesize configurations without the ESM entry.
     */
    const testing = requireModule('@bymax-one/nest-config/testing') as Record<string, unknown>

    expect(typeof testing.createTestConfig).toBe('function')
    expect(typeof testing.configTestingModule).toBe('function')
  })
})
