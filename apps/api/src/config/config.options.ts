/**
 * @fileoverview The single source of truth for how this service registers the
 * config module. It assembles the `BymaxConfigModuleOptions` the async factory
 * returns (schema, composed source, observability hook, strict flag) and
 * exports the strict choice as a constant. The `/config/meta` endpoint reports
 * that same constant: the library's `BYMAX_CONFIG_OPTIONS` token is registered
 * internally and not exported for downstream injection, so the application's
 * own registration is the honest source of the effective options view.
 * @layer Config
 */

import type { BymaxConfigModuleOptions } from '@bymax-one/nest-config'

import { buildConfigSource } from './config-source.js'
import { envSchema } from './env.schema.js'
import { logConfigIssues } from './on-validation-error.js'

/**
 * Whether this service registers the config module in strict mode.
 *
 * `false` means source variables that match a namespace prefix but no declared
 * leaf are tolerated rather than rejected. It is exported so the metadata
 * endpoint reports exactly what the registration passed, without depending on
 * the library's internal options token.
 */
export const APP_CONFIG_STRICT = false

/**
 * Assemble the options for the single asynchronous module registration.
 *
 * Called by the `forRootAsync` factory: it composes the raw source once, wires
 * the value-free observability hook, and pins the strict flag. Returning a
 * fresh object per call keeps the composition explicit and free of hidden
 * shared state.
 *
 * @returns The fully resolved options for `BymaxConfigModule.forRootAsync`.
 */
export function buildConfigModuleOptions(): BymaxConfigModuleOptions<typeof envSchema> {
  return {
    schema: envSchema,
    source: buildConfigSource(),
    onValidationError: logConfigIssues,
    strict: APP_CONFIG_STRICT,
  }
}
