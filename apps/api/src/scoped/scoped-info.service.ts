/**
 * @fileoverview Reads the scoped demonstration configuration through the
 * `ConfigService` instance `ScopedModule` registers for itself. Because
 * `BymaxConfigModule.forRoot` is imported with `isGlobal: false` inside
 * `ScopedModule`, this service resolves the module-local binding, not the
 * application's globally registered `ConfigService<AppConfig>`, even though
 * both share the exact same class token at runtime.
 * @layer Service
 */

import { ConfigService } from '@bymax-one/nest-config'
import { Inject, Injectable } from '@nestjs/common'

import type { ScopedConfig } from './scoped-env.schema.js'

/** The response view served by `GET /scoped/info`. */
export interface ScopedInfoView {
  /** The scoped demonstration's label leaf. */
  readonly label: string
  /** The scoped demonstration's TTL leaf, in seconds. */
  readonly ttlSeconds: number
}

/**
 * Serves the scoped demonstration module's own validated configuration.
 */
@Injectable()
export class ScopedInfoService {
  public constructor(@Inject(ConfigService) private readonly config: ConfigService<ScopedConfig>) {}

  /**
   * Return the scoped demonstration's current values.
   *
   * @returns The label and TTL leaves resolved from the module-scoped config.
   */
  public getInfo(): ScopedInfoView {
    return {
      label: this.config.get('scopedDemo.label'),
      ttlSeconds: this.config.get('scopedDemo.ttlSeconds'),
    }
  }
}
