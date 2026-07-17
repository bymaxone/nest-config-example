/**
 * @fileoverview The second, contrasting composition style: a factory provider
 * that injects the frozen configuration directly through the library's
 * `BYMAX_CONFIG` token instead of going through `ConfigService`. Service-based
 * composition (`FakeLibModule`, `FakeLibService`) fits a consumer that reads a
 * handful of named leaves and benefits from `get`'s dot-path inference.
 * Token-based composition fits a consumer that wants the whole validated root
 * as one reference, for example to pass it wholesale into a third-party
 * client's own config shape or to prove reference identity, as the spec below
 * does for `getAll()`.
 * @layer Constants
 */

import { BYMAX_CONFIG } from '@bymax-one/nest-config'
import type { FactoryProvider } from '@nestjs/common'

import type { AppConfig } from '../config/env.schema.js'

/** Injection token for the frozen configuration root re-exposed by this module. */
export const RAW_CONFIG_ROOT: unique symbol = Symbol('RAW_CONFIG_ROOT')

/**
 * A factory provider consuming `BYMAX_CONFIG` directly, with no `ConfigService`
 * in between.
 *
 * The factory is the identity function: it exists to make the token-based
 * wiring explicit (`provide`, `useFactory`, `inject: [BYMAX_CONFIG]`) as its
 * own provider declaration, contrasted with the service-based
 * {@link FakeLibModule} above it in this feature.
 */
export const rawConfigRootProvider: FactoryProvider<Readonly<AppConfig>> = {
  provide: RAW_CONFIG_ROOT,
  useFactory: (config: Readonly<AppConfig>) => config,
  inject: [BYMAX_CONFIG],
}
