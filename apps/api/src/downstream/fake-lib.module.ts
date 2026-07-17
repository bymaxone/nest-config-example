/**
 * @fileoverview A miniature dynamic module faithfully replicating how a
 * sibling `@bymax-one/*` library (`nest-logger`, `nest-cache`) exposes a
 * `forRootAsync` registration: the caller supplies a factory that receives the
 * host's `ConfigService` and returns the library's own plain options object,
 * which the module then registers under a Symbol token for explicit
 * `@Inject`. The library itself never touches the raw process environment.
 * @layer Module
 */

import { ConfigService } from '@bymax-one/nest-config'
import type { DynamicModule, FactoryProvider } from '@nestjs/common'
import { Module } from '@nestjs/common'

import type { AppConfig } from '../config/env.schema.js'
import { FakeLibService } from './fake-lib.service.js'
import type { FakeLibOptions } from './fake-lib.tokens.js'
import { FAKE_LIB_OPTIONS } from './fake-lib.tokens.js'

/** Async registration options for {@link FakeLibModule.forRootAsync}. */
export interface FakeLibAsyncOptions {
  /**
   * Builds the library's plain options object from the host's validated
   * `ConfigService`, exactly as a real sibling library's factory would.
   */
  readonly useFactory: (config: ConfigService<AppConfig>) => FakeLibOptions
}

/**
 * The fake sibling library's dynamic module.
 *
 * `forRootAsync` is the only entry point, matching the family convention that
 * every consumer wires its dependencies through an explicit factory rather
 * than ambient lookups.
 */
@Module({})
export class FakeLibModule {
  /**
   * Register the module, resolving its options from the supplied factory.
   *
   * @param options - The async options carrying the host-supplied factory.
   * @returns A dynamic module providing and exporting {@link FakeLibService}
   * and the {@link FAKE_LIB_OPTIONS} token.
   */
  public static forRootAsync(options: FakeLibAsyncOptions): DynamicModule {
    const optionsProvider: FactoryProvider<FakeLibOptions> = {
      provide: FAKE_LIB_OPTIONS,
      useFactory: options.useFactory,
      inject: [ConfigService],
    }

    return {
      module: FakeLibModule,
      providers: [optionsProvider, FakeLibService],
      exports: [FakeLibService, FAKE_LIB_OPTIONS],
    }
  }
}
