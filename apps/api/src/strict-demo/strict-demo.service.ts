/**
 * @fileoverview Builds the strict-mode metadata view consumed by the Strict
 * page: this application's own `strict` registration flag (the same source
 * `/config/meta` reports, since the library's `BYMAX_CONFIG_OPTIONS` token is
 * registered internally and not exported for downstream injection), plus the
 * curated Boot Lab scenario ids that demonstrate strict mode's contrast.
 * @layer Service
 */

import { Injectable } from '@nestjs/common'

import { APP_CONFIG_STRICT } from '../config/config.options.js'

/** The response view served by `GET /strict/scenarios`. */
export interface StrictScenariosView {
  /** Whether this application registers its own config module in strict mode. */
  readonly appStrict: boolean
  /** The Boot Lab scenario id demonstrating a rejected unknown key under strict mode. */
  readonly strictScenarioId: string
  /** The Boot Lab scenario id demonstrating the same source tolerated non-strictly. */
  readonly contrastScenarioId: string
  /** A human-readable explanation of the contrast, for the Strict page. */
  readonly explanation: string
}

/**
 * Serves the strict-mode metadata the Strict page renders.
 */
@Injectable()
export class StrictDemoService {
  /**
   * Return the app's strict flag alongside the contrasting Boot Lab scenario ids.
   *
   * @returns The strict metadata view.
   */
  public getScenarios(): StrictScenariosView {
    return {
      appStrict: APP_CONFIG_STRICT,
      strictScenarioId: 'strict-unknown',
      contrastScenarioId: 'valid',
      explanation:
        'This application registers its own configuration with strict: false, so an ' +
        'unrecognized environment variable is tolerated. The Boot Lab "strict-unknown" ' +
        'scenario re-runs validation with strict: true to show BYMAX_CONFIG_UNKNOWN_KEY ' +
        'rejecting that same variable, contrasted against the "valid" scenario, which ' +
        'passes under either mode.',
    }
  }
}
