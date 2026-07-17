/**
 * @fileoverview The boot-statistics holder and its DI token. Configuration is
 * validated exactly once, during application creation; the bootstrap measures
 * how long that takes and records it here, and the health and metadata
 * endpoints read it back through the `BOOT_STATS` token. A single shared holder
 * is used deliberately: the value is unknown until module init completes, so
 * the bootstrap writes it once, after creation, into the same object the DI
 * container already handed to the consumers.
 * @layer Constants
 */

/**
 * Injection token for the shared {@link BootStats} holder.
 *
 * A module-local `Symbol`, injected explicitly with `@Inject(BOOT_STATS)`
 * wherever the boot duration is reported.
 */
export const BOOT_STATS: unique symbol = Symbol('BOOT_STATS')

/**
 * Boot-time statistics recorded once during bootstrap.
 */
export interface BootStats {
  /**
   * Milliseconds spent creating the application context, which contains the
   * single configuration validation pass. Zero until the bootstrap records it.
   */
  validationDurationMs: number
}

/**
 * The one shared boot-statistics holder.
 *
 * Registered as a value provider under {@link BOOT_STATS} and mutated exactly
 * once by {@link recordValidationDuration} after creation, so every consumer
 * that injected the token observes the recorded duration.
 */
export const bootStats: BootStats = { validationDurationMs: 0 }

/**
 * Record the measured bootstrap duration into the shared holder.
 *
 * Called once by the bootstrap immediately after the application context
 * resolves. Consumers read the value later, per request, so no consumer ever
 * observes the pre-recording zero in practice.
 *
 * @param durationMs - Milliseconds the application context took to create.
 */
export function recordValidationDuration(durationMs: number): void {
  bootStats.validationDurationMs = durationMs
}
