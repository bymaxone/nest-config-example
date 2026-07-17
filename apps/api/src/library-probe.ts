/**
 * @fileoverview Compile-time resolution proof for the server subpath (`.`) of
 * `@bymax-one/nest-config`. Importing the module, typed accessor, schema factory,
 * and validation error from the package root forces the TypeScript resolver to
 * walk the published `exports` map to the shipped declarations, so a missing or
 * broken `.` subpath fails the typecheck rather than a later runtime import. The
 * exported marker is deliberately inert: it records only that each symbol
 * resolved to a value and performs no configuration work.
 * @layer probe
 */

import {
  BymaxConfigModule,
  BymaxConfigValidationError,
  ConfigService,
  defineEnv,
} from '@bymax-one/nest-config'

/**
 * Inert marker proving every server-subpath symbol resolved to a runtime value.
 *
 * Each field references one public export so `noUnusedLocals` keeps the imports
 * meaningful; the booleans are computed at module load with no side effects and
 * the object is frozen to signal it is a read-only proof, not application state.
 */
export const SERVER_SUBPATH_PROBE = Object.freeze({
  hasModule: typeof BymaxConfigModule === 'function',
  hasService: typeof ConfigService === 'function',
  hasDefineEnv: typeof defineEnv === 'function',
  hasValidationError: typeof BymaxConfigValidationError === 'function',
})
