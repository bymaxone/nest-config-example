/**
 * @fileoverview Injection tokens and the options contract for `FakeLibModule`,
 * a miniature stand-in for how sibling `@bymax-one/*` libraries (`nest-logger`,
 * `nest-cache`) receive their configuration: never the raw process environment,
 * always a plain options object the host builds from its own validated
 * `ConfigService`.
 * @layer Constants
 */

/**
 * Injection token for the resolved {@link FakeLibOptions}.
 *
 * A module-local `Symbol`, injected explicitly with `@Inject(FAKE_LIB_OPTIONS)`,
 * mirroring the module-local Symbol tokens `@bymax-one/nest-config` exports.
 */
export const FAKE_LIB_OPTIONS: unique symbol = Symbol('FAKE_LIB_OPTIONS')

/**
 * The plain options object a sibling library's `forRootAsync` factory returns.
 *
 * Every field is a value already validated and coerced by this application's
 * own `ConfigService`; the fake library never parses or reads the environment.
 */
export interface FakeLibOptions {
  /** The backing connection URL, sourced from `redis.url`. */
  readonly url: string
  /** A fixed namespace this application registers itself under. */
  readonly namespace: string
  /** A default expiry in seconds, sourced from `auth.accessTtlSeconds`. */
  readonly ttlSeconds: number
}
