/**
 * Unit tests for the fake sibling library's dynamic module.
 *
 * Layer: unit.
 * Goal: prove `forRootAsync` resolves its factory with the injected
 * `ConfigService`, so `FakeLibService` receives coerced, validated values
 * (numbers are numbers, not the string-shaped source), never a raw read of
 * the process environment.
 * Mocks: none; `BymaxConfigModule.forRootAsync` registers the production
 * config module globally with a synthesized source (the same registration
 * style `app.module.ts` uses in production), so `ConfigService` resolves into
 * `FakeLibModule` the same way it does at runtime.
 */

import { BymaxConfigModule } from '@bymax-one/nest-config'
import { describe, expect, it } from '@jest/globals'
import { Test } from '@nestjs/testing'

import { envSchema } from '../config/env.schema.js'
import { FakeLibModule } from './fake-lib.module.js'
import { FakeLibService } from './fake-lib.service.js'

/** A complete, valid source with every required leaf supplied explicitly. */
function buildTestSource(): Record<string, string> {
  return {
    DB_CONNECTION_STRING: 'postgres://localhost:5432/example',
    REDIS_URL: 'redis://cache:6379',
    AUTH_JWT_SECRET: 'unit-test-only-fake-jwt-secret-0000000',
    AUTH_ACCESS_TTL_SECONDS: '1800',
    MAIL_FROM: 'noreply@example.com',
  }
}

describe('FakeLibModule.forRootAsync', () => {
  it('resolves the factory with the injected ConfigService, yielding coerced values', async () => {
    /**
     * Factory-injection scenario. The factory must receive a real
     * `ConfigService` and the resulting options must carry the validated,
     * coerced leaf values, proving the factory never touches the raw process
     * environment.
     */
    const moduleRef = await Test.createTestingModule({
      imports: [
        BymaxConfigModule.forRootAsync({
          useFactory: () => ({ schema: envSchema, source: buildTestSource() }),
        }),
        FakeLibModule.forRootAsync({
          useFactory: (injected) => ({
            url: injected.get('redis.url'),
            namespace: 'test-namespace',
            ttlSeconds: injected.get('auth.accessTtlSeconds'),
          }),
        }),
      ],
    }).compile()

    const service = moduleRef.get(FakeLibService)
    const options = service.getOptions()

    expect(options.url).toBe('redis://cache:6379')
    expect(options.ttlSeconds).toBe(1800)
    expect(typeof options.ttlSeconds).toBe('number')
  })
})
