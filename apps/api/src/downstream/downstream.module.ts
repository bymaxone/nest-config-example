/**
 * @fileoverview Wires the downstream composition demonstration: it registers
 * the fake sibling library through `forRootAsync`, building its options from
 * this application's own validated `ConfigService`, alongside the contrasting
 * token-based `RAW_CONFIG_ROOT` provider. The registration lives here, in the
 * sole consuming feature module, rather than in `app.module.ts`, so
 * `FakeLibModule` stays properly encapsulated instead of requiring a global
 * flag; `ConfigService` and `BYMAX_CONFIG` are already available anywhere
 * because the root config module registers them globally.
 * @layer Module
 */

import { ConfigService } from '@bymax-one/nest-config'
import { Module } from '@nestjs/common'

import type { AppConfig } from '../config/env.schema.js'
import { DownstreamController } from './downstream.controller.js'
import { DownstreamService } from './downstream.service.js'
import { FakeLibModule } from './fake-lib.module.js'
import { rawConfigRootProvider } from './raw-config-root.provider.js'

/** Build the fake library's options from the host's validated configuration. */
function buildFakeLibOptions(config: ConfigService<AppConfig>): {
  url: string
  namespace: string
  ttlSeconds: number
} {
  return {
    url: config.get('redis.url'),
    namespace: 'nest-config-example',
    ttlSeconds: config.get('auth.accessTtlSeconds'),
  }
}

/**
 * Feature module for the downstream sibling-library composition demonstration.
 */
@Module({
  imports: [FakeLibModule.forRootAsync({ useFactory: buildFakeLibOptions })],
  controllers: [DownstreamController],
  providers: [DownstreamService, rawConfigRootProvider],
})
export class DownstreamModule {}
