/**
 * @fileoverview Typed errors for the Boot Lab control paths. A busy runner is a
 * normal, expected condition (single-flight concurrency), so it is modeled as a
 * dedicated error the controller maps to a 409 response rather than a generic
 * failure. Keeping it a distinct type stops a concurrency rejection from being
 * conflated with a probe validation or infrastructure outcome.
 * @layer Error
 */

/**
 * Raised when a probe run is requested while another run is already active.
 *
 * The Boot Lab runs one probe at a time; a concurrent request is rejected with
 * this error, which the controller surfaces as HTTP 409.
 */
export class BootLabBusyError extends Error {
  /**
   * Build the busy error with a stable, value-free message.
   */
  public constructor() {
    super('a probe run is already in progress')
    this.name = 'BootLabBusyError'
  }
}
