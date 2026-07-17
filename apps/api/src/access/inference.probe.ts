/**
 * @fileoverview Compile-time probe pinning the `ConfigService.get` dot-path
 * inference contract: every valid two-level path resolves to its exact schema
 * type with no cast, an undeclared path is a compile error, and a wrong-type
 * binding from a valid path is a compile error. This file is never executed;
 * `tsc --noEmit` is its only runner. The `@ts-expect-error` blocks are
 * load-bearing: if the library's inference ever loosens, the expected error
 * stops firing and the typecheck gate fails, which is the point. This is the
 * only file in the project permitted to carry `@ts-expect-error`, hence its
 * `.probe.` filename, matched by the repository's suppression-comment gate.
 * @layer Utility
 */

import type { ConfigService } from '@bymax-one/nest-config'

import type { AppConfig } from '../config/env.schema.js'

/**
 * Exercise the compile-time dot-path inference contract for `ConfigService.get`.
 *
 * Never called at runtime; its sole purpose is to be type-checked. Every valid
 * path assigns to its exact inferred type with no cast, proving inference
 * flows end to end from the schema. The two `@ts-expect-error` blocks pin the
 * two ways the contract must fail to compile.
 *
 * @param config - A typed accessor, referenced only for its type, never invoked.
 * @returns The three successfully inferred values, so every declaration is used.
 */
function probeInference(config: ConfigService<AppConfig>): readonly [string, number, boolean] {
  const databaseUrl: string = config.get('database.url')
  const serverPort: number = config.get('server.port')
  const bootLabEnabled: boolean = config.get('features.bootLab')

  // @ts-expect-error 'nope.nope' is not a declared namespace.leaf path.
  config.get('nope.nope')

  // @ts-expect-error server.port resolves to number, not assignable to string.
  const wrongType: string = config.get('server.port')
  void wrongType

  return [databaseUrl, serverPort, bootLabEnabled]
}

/** Frozen export referencing the probe so it is never tree-shaken or unused. */
export const INFERENCE_PROBE = Object.freeze({ probeInference })
