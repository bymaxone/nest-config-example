/**
 * Module-compilation failure harness.
 *
 * Layer: e2e.
 * Goal: prove that compiling a Nest module with a broken source rejects with the
 * structured, value-free BymaxConfigValidationError, so the fail-fast contract is
 * asserted with the real registration path, not just through spawned probes.
 * Mocks: none; a small schema and a deliberately broken source drive the failure.
 */

import 'reflect-metadata'

import { BymaxConfigModule, BymaxConfigValidationError, defineEnv } from '@bymax-one/nest-config'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from '@jest/globals'
import { z } from 'zod'

/** A small schema whose two leaves are both violated by the broken source. */
const schema = defineEnv({
  database: z.object({ url: z.url() }),
  auth: z.object({ jwtSecret: z.string().min(32) }),
})

/** A recognizable bad value used to assert the report never echoes it. */
const BAD_URL = 'definitely-not-a-url'

describe('module-compilation failure harness (e2e)', () => {
  it('rejects compilation with a structured, value-free validation error', async () => {
    /**
     * Structured-failure scenario. Compiling with an invalid URL and a missing
     * secret must reject with a BymaxConfigValidationError carrying the top-level
     * code and one structured issue per leaf, none echoing the source value.
     */
    let caught: unknown
    try {
      await Test.createTestingModule({
        imports: [BymaxConfigModule.forRoot({ schema, source: { DATABASE_URL: BAD_URL } })],
      }).compile()
    } catch (error) {
      caught = error
    }

    if (!(caught instanceof BymaxConfigValidationError)) {
      throw new Error('expected a BymaxConfigValidationError')
    }

    // Top-level code and one issue per broken leaf, in a structured shape.
    expect(caught.code).toBe('BYMAX_CONFIG_VALIDATION')
    expect(caught.issues).toHaveLength(2)
    for (const issue of caught.issues) {
      expect(typeof issue.path).toBe('string')
      expect(typeof issue.variable).toBe('string')
      expect(typeof issue.code).toBe('string')
      expect(typeof issue.message).toBe('string')
      // Value-free: no message repeats the received input.
      expect(issue.message).not.toContain(BAD_URL)
    }

    const variables = caught.issues.map((issue) => issue.variable)
    expect(variables).toContain('DATABASE_URL')
    expect(variables).toContain('AUTH_JWT_SECRET')
  })
})
