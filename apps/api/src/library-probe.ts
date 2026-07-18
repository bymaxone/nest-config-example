/**
 * @fileoverview Compile-time resolution proof for the server subpath (`.`) of
 * `@bymax-one/nest-config`. Importing the module, typed accessor, schema factory,
 * validation error, and error-code catalog from the package root, and naming
 * every advanced type utility in a single type surface, forces the TypeScript
 * resolver to walk the published `exports` map to the shipped declarations, so a
 * missing or broken `.` subpath fails the typecheck rather than a later runtime
 * import. The exported markers are deliberately inert: they record only that each
 * symbol resolved and perform no configuration work.
 * @layer probe
 */

import {
  BymaxConfigModule,
  BymaxConfigValidationError,
  ConfigErrorCode,
  ConfigService,
  defineEnv,
} from '@bymax-one/nest-config'
import type {
  ConfigValidationCode,
  EnvLeaf,
  EnvNamespace,
  EnvOutput,
  EnvSchema,
  EnvShape,
  Path,
  PathValue,
} from '@bymax-one/nest-config'

/**
 * Minimal two-level config type used only to instantiate the generic path
 * utilities below. It exists purely so `Path` and `PathValue` have a concrete
 * argument to resolve against; it is never constructed at runtime.
 */
interface SampleConfig {
  readonly server: { readonly port: number }
}

/**
 * Compile-time reference to every advanced type utility exported from the server
 * subpath. Each member forces the resolver to type one exported utility, so a
 * renamed or dropped type export fails `tsc` here instead of in downstream
 * generic code. The type is never instantiated; naming it in the module's
 * exported surface is what keeps every referenced import meaningful.
 */
export type ServerSubpathTypeSurface = {
  readonly leaf: EnvLeaf
  readonly namespace: EnvNamespace
  readonly shape: EnvShape
  readonly schema: EnvSchema
  readonly output: EnvOutput<EnvShape>
  readonly path: Path<SampleConfig>
  readonly pathValue: PathValue<SampleConfig, 'server.port'>
  readonly validationCode: ConfigValidationCode
}

/**
 * Inert marker proving every server-subpath value export resolved at runtime.
 *
 * Each field references one public value export so `noUnusedLocals` keeps the
 * imports meaningful; the booleans are computed at module load with no side
 * effects and the object is frozen to signal it is a read-only proof, not
 * application state.
 */
export const SERVER_SUBPATH_PROBE = Object.freeze({
  hasModule: typeof BymaxConfigModule === 'function',
  hasService: typeof ConfigService === 'function',
  hasDefineEnv: typeof defineEnv === 'function',
  hasValidationError: typeof BymaxConfigValidationError === 'function',
  hasErrorCatalog: typeof ConfigErrorCode.VALIDATION === 'string',
})
