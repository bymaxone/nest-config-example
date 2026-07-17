/**
 * Unit tests for the config-tree service.
 *
 * Layer: unit.
 * Goal: prove the masked tree hides the secret while keeping real values, and
 * the metadata summary reports namespaces, present-leaf count, the app's strict
 * flag, and the boot-recorded validation duration.
 * Mocks: a hand-built {@link BootStats}; the config is a real frozen object from
 * `createTestConfig`, so the production validate-and-freeze pipeline runs.
 */

import { ConfigService } from '@bymax-one/nest-config'
import { createTestConfig } from '@bymax-one/nest-config/testing'
import { describe, expect, it } from '@jest/globals'

import type { BootStats } from '../common/boot-stats.js'
import { MASK } from '../common/mask.js'
import type { AppConfig } from '../config/env.schema.js'
import { envSchema } from '../config/env.schema.js'
import { ConfigTreeService } from './config-tree.service.js'

/** Build the service over a real validated config and a fixed boot duration. */
function buildService(durationMs: number): ConfigTreeService {
  const config = new ConfigService<AppConfig>(
    createTestConfig(envSchema, {
      database: { url: 'postgres://db:5432/app' },
      redis: { url: 'redis://localhost:6379' },
      auth: { jwtSecret: 'x'.repeat(32) },
      mail: { from: 'noreply@example.com' },
    }),
  )
  const bootStats: BootStats = { validationDurationMs: durationMs }
  return new ConfigTreeService(config, bootStats)
}

describe('ConfigTreeService', () => {
  it('masks the secret leaf while keeping non-secret values real', () => {
    /**
     * Masking scenario. `auth.jwtSecret` must be masked on the way out while a
     * non-secret leaf like `database.url` keeps its validated value, proving the
     * app-policy masking is applied to the frozen tree.
     */
    const tree = buildService(4).getMaskedTree()

    expect(tree.auth).toMatchObject({ jwtSecret: MASK })
    expect(tree.database).toMatchObject({ url: 'postgres://db:5432/app' })
  })

  it('reads the validated server port through the globally injected config', () => {
    /**
     * Bootstrap-port scenario. The bootstrap binds the validated `server.port`,
     * which defaults to 3001 when the source omits it, so the accessor must
     * return that coerced number for `main.ts` to listen on.
     */
    expect(buildService(1).getServerPort()).toBe(3001)
  })

  it('reports namespaces, present-leaf count, strict flag, and duration', () => {
    /**
     * Metadata scenario. The summary must reflect the eight namespaces, the
     * twelve present leaves (the unset optional `mail.replyTo` is not counted),
     * the app's non-strict registration, and the injected boot duration.
     */
    const meta = buildService(7).getMeta()

    expect(meta.namespaces).toHaveLength(8)
    expect(meta.leafCount).toBe(12)
    expect(meta.strict).toBe(false)
    expect(meta.validationDurationMs).toBe(7)
  })
})
