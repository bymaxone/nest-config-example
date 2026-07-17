/**
 * Unit tests for the downstream aggregation service.
 *
 * Layer: unit.
 * Goal: prove the combined view forwards the fake library's options, and that
 * the `BYMAX_CONFIG`-token-injected raw root is byte-for-byte and reference-
 * identical to what `ConfigService.getAll()` returns.
 * Mocks: a stub `FakeLibService` provided through the testing module; the
 * config and raw root are the real frozen object from `createTestConfig`,
 * matching how the module wires `RAW_CONFIG_ROOT` and `ConfigService` from the
 * one `BYMAX_CONFIG` instance.
 */

import { ConfigService } from '@bymax-one/nest-config'
import { createTestConfig } from '@bymax-one/nest-config/testing'
import { describe, expect, it } from '@jest/globals'
import { Test } from '@nestjs/testing'

import type { AppConfig } from '../config/env.schema.js'
import { envSchema } from '../config/env.schema.js'
import { DownstreamService } from './downstream.service.js'
import { FakeLibService } from './fake-lib.service.js'
import type { FakeLibOptions } from './fake-lib.tokens.js'
import { RAW_CONFIG_ROOT } from './raw-config-root.provider.js'

const fakeOptions: FakeLibOptions = {
  url: 'redis://cache:6379',
  namespace: 'nest-config-example',
  ttlSeconds: 900,
}

/** Build a real, validated frozen config with the given required leaves set. */
function buildConfig(jwtSecret: string): Readonly<AppConfig> {
  return createTestConfig(envSchema, {
    database: { url: 'postgres://db:5432/app' },
    redis: { url: 'redis://cache:6379' },
    auth: { jwtSecret },
    mail: { from: 'noreply@example.com' },
  })
}

/** Build the service through a testing module with the given raw root and config. */
async function buildService(
  rawRoot: Readonly<AppConfig>,
  config: ConfigService<AppConfig>,
): Promise<DownstreamService> {
  const moduleRef = await Test.createTestingModule({
    providers: [
      DownstreamService,
      { provide: FakeLibService, useValue: { getOptions: () => fakeOptions } },
      { provide: RAW_CONFIG_ROOT, useValue: rawRoot },
      { provide: ConfigService, useValue: config },
    ],
  }).compile()

  return moduleRef.get(DownstreamService)
}

describe('DownstreamService', () => {
  it('forwards the fake library options unchanged', async () => {
    /**
     * Fake-library scenario. The view must carry exactly what FakeLibService
     * reports, with no transformation.
     */
    const frozenRoot = buildConfig('x'.repeat(32))
    const service = await buildService(frozenRoot, new ConfigService<AppConfig>(frozenRoot))

    expect(service.getOptionsView().fakeLib).toEqual(fakeOptions)
  })

  it('reports the token-injected root as the same reference ConfigService.getAll() returns', async () => {
    /**
     * Reference-equality scenario. The `RAW_CONFIG_ROOT` token and
     * `ConfigService` are both bound to the one frozen `BYMAX_CONFIG`
     * instance, so `getAll()` must return the identical object reference, not
     * a structurally equal copy.
     */
    const frozenRoot = buildConfig('x'.repeat(32))
    const service = await buildService(frozenRoot, new ConfigService<AppConfig>(frozenRoot))

    const view = service.getOptionsView()

    expect(view.rawConfigToken.sameReferenceAsConfigService).toBe(true)
    expect(view.rawConfigToken.namespaceCount).toBe(Object.keys(frozenRoot).length)
  })

  it('reports the reference as false when the injected root diverges from ConfigService', async () => {
    /**
     * Negative scenario. If a caller ever wired the token and the service to
     * two different config instances, the comparison must honestly report
     * `false` rather than always reading `true`.
     */
    const rootA = buildConfig('x'.repeat(32))
    const rootB = buildConfig('y'.repeat(32))
    const service = await buildService(rootA, new ConfigService<AppConfig>(rootB))

    expect(service.getOptionsView().rawConfigToken.sameReferenceAsConfigService).toBe(false)
  })
})
