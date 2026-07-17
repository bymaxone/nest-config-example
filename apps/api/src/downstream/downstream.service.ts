/**
 * @fileoverview Aggregates the two downstream composition demonstrations into
 * the single view `GET /downstream/options` serves: the fake sibling
 * library's resolved options, and proof that the token-injected raw
 * configuration is the exact same frozen reference `ConfigService.getAll()`
 * returns.
 * @layer Service
 */

import { ConfigService } from '@bymax-one/nest-config'
import { Inject, Injectable } from '@nestjs/common'

import type { AppConfig } from '../config/env.schema.js'
import { FakeLibService } from './fake-lib.service.js'
import type { FakeLibOptions } from './fake-lib.tokens.js'
import { RAW_CONFIG_ROOT } from './raw-config-root.provider.js'

/** The token-based composition summary half of the response view. */
export interface RawConfigTokenView {
  /** The number of top-level namespaces on the injected raw root. */
  readonly namespaceCount: number
  /** Whether the token-injected object is the identical reference `getAll()` returns. */
  readonly sameReferenceAsConfigService: boolean
}

/** The full response view served by `GET /downstream/options`. */
export interface DownstreamOptionsView {
  /** The options the fake sibling library resolved through its own factory. */
  readonly fakeLib: FakeLibOptions
  /** The token-based composition summary, secret-free by construction. */
  readonly rawConfigToken: RawConfigTokenView
}

/**
 * Builds the combined view of both downstream composition demonstrations.
 */
@Injectable()
export class DownstreamService {
  public constructor(
    @Inject(FakeLibService) private readonly fakeLib: FakeLibService,
    @Inject(RAW_CONFIG_ROOT) private readonly rawConfig: Readonly<AppConfig>,
    @Inject(ConfigService) private readonly config: ConfigService<AppConfig>,
  ) {}

  /**
   * Build the response view for `GET /downstream/options`.
   *
   * @returns The fake library's options and the token-based composition summary.
   */
  public getOptionsView(): DownstreamOptionsView {
    return {
      fakeLib: this.fakeLib.getOptions(),
      rawConfigToken: {
        namespaceCount: Object.keys(this.rawConfig).length,
        sameReferenceAsConfigService: this.rawConfig === this.config.getAll(),
      },
    }
  }
}
