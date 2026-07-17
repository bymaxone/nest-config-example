/**
 * @fileoverview Read-only views over the validated configuration for the
 * dashboard: the masked tree and a small metadata summary. The masking is
 * application policy applied here on the way out; the strict flag is read from
 * this application's own registration constant because the library's
 * `BYMAX_CONFIG_OPTIONS` token is registered internally and not exported for
 * downstream injection.
 * @layer Service
 */

import { ConfigService } from '@bymax-one/nest-config'
import { Inject, Injectable } from '@nestjs/common'

import type { BootStats } from '../common/boot-stats.js'
import { BOOT_STATS } from '../common/boot-stats.js'
import { maskConfigTree, SECRET_PATHS } from '../common/mask.js'
import { APP_CONFIG_STRICT } from '../config/config.options.js'
import type { AppConfig } from '../config/env.schema.js'

/** The metadata summary returned by `GET /config/meta`. */
export interface ConfigMeta {
  /** The top-level namespace names of the validated configuration. */
  readonly namespaces: readonly string[]
  /** The number of two-level leaves present in the validated tree; an unset optional leaf is not counted. */
  readonly leafCount: number
  /** Whether the app registered the config module in strict mode. */
  readonly strict: boolean
  /** The boot-recorded validation duration in milliseconds. */
  readonly validationDurationMs: number
}

/**
 * Builds the masked configuration tree and the metadata summary.
 */
@Injectable()
export class ConfigTreeService {
  public constructor(
    @Inject(ConfigService) private readonly config: ConfigService<AppConfig>,
    @Inject(BOOT_STATS) private readonly bootStats: BootStats,
  ) {}

  /**
   * Return the frozen configuration with secret leaves masked by app policy.
   *
   * @returns A structural copy of the config tree with secrets replaced.
   */
  public getMaskedTree(): Record<string, unknown> {
    return maskConfigTree(this.config.getAll(), SECRET_PATHS)
  }

  /**
   * Return the validated port this instance binds to.
   *
   * Read through the globally injected `ConfigService`, so the bootstrap binds
   * the same validated value the rest of the app sees. The container-level
   * `ConfigService` token is ambiguous once the scoped demonstration module
   * registers its own non-global one, so `main.ts` resolves this service by its
   * unique token and reads the port here instead of looking the token up
   * directly.
   *
   * @returns The validated `server.port` value.
   */
  public getServerPort(): number {
    return this.config.get('server.port')
  }

  /**
   * Return the namespaces, leaf count, strict flag, and validation duration.
   *
   * @returns The metadata summary consumed by the overview dashboard.
   */
  public getMeta(): ConfigMeta {
    const tree = this.config.getAll()
    const namespaces = Object.keys(tree)
    // Every namespace value is a validated object group, so its own keys are the
    // present leaves; summing them counts leaves without indexing by a dynamic
    // key and without a guard for a shape the schema never produces.
    const groups = Object.values(tree) as ReadonlyArray<Record<string, unknown>>
    const leafCount = groups.reduce<number>((count, group) => count + Object.keys(group).length, 0)

    return {
      namespaces,
      leafCount,
      strict: APP_CONFIG_STRICT,
      validationDurationMs: this.bootStats.validationDurationMs,
    }
  }
}
