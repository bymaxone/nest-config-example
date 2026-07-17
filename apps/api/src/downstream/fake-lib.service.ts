/**
 * @fileoverview The service half of the fake sibling library: it never reads
 * configuration itself, only the plain options object handed to it through
 * dependency injection under the {@link FAKE_LIB_OPTIONS} token.
 * @layer Service
 */

import { Inject, Injectable } from '@nestjs/common'

import type { FakeLibOptions } from './fake-lib.tokens.js'
import { FAKE_LIB_OPTIONS } from './fake-lib.tokens.js'

/**
 * A miniature stand-in for a sibling `@bymax-one/*` library's own service.
 *
 * It receives its options exclusively through explicit `@Inject`, never by
 * reading the raw process environment or importing the host's config schema,
 * which is exactly the contract every sibling library is expected to honor.
 */
@Injectable()
export class FakeLibService {
  public constructor(@Inject(FAKE_LIB_OPTIONS) private readonly options: FakeLibOptions) {}

  /**
   * Return the options this instance was configured with.
   *
   * @returns The plain options object built by the host's `forRootAsync` factory.
   */
  public getOptions(): FakeLibOptions {
    return this.options
  }
}
