/**
 * @fileoverview A process-lifetime request counter. It exists to make one thing
 * observable: the served-request count climbs with every call while the
 * boot-recorded validation duration stays constant, evidence that configuration
 * is validated once at bootstrap and never re-validated per request.
 * @layer Service
 */

import { Injectable } from '@nestjs/common'

/**
 * Counts requests served since the process started.
 */
@Injectable()
export class RequestCounterService {
  /** The running total of served requests. */
  private served = 0

  /**
   * Increment the counter and return the new total.
   *
   * @returns The served-request count including the current call.
   */
  public next(): number {
    this.served += 1
    return this.served
  }
}
