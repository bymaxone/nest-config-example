/**
 * @fileoverview The application root module. It registers the config module once
 * with `forRootAsync`, whose factory composes the validation source from the
 * process environment and the secrets overlay. This is the copy-paste reference
 * for every downstream consumer: the source composition and its precedence are
 * owned entirely by this caller, not by the library.
 * @layer Module
 */

import { BymaxConfigModule } from '@bymax-one/nest-config'
import { Module } from '@nestjs/common'

import { AccessModule } from './access/access.module.js'
import { BootLabModule } from './boot-lab/boot-lab.module.js'
import { BootStatsModule } from './common/boot-stats.module.js'
import { buildConfigModuleOptions } from './config/config.options.js'
import { ConfigTreeModule } from './config-tree/config-tree.module.js'
import { DownstreamModule } from './downstream/downstream.module.js'
import { HealthModule } from './health/health.module.js'
import { MappingModule } from './mapping/mapping.module.js'
import { ScopedModule } from './scoped/scoped.module.js'
import { StrictDemoModule } from './strict-demo/strict-demo.module.js'
import { TestingCookbookModule } from './testing-cookbook/testing-cookbook.module.js'

/**
 * Root module wiring the validated configuration into the DI container.
 *
 * `BymaxConfigModule.forRootAsync` runs {@link buildConfigModuleOptions} once at
 * bootstrap, which composes the process environment with the secrets overlay as
 * the source (the overlay spread last), so the overlay wins on conflicts and
 * precedence stays an explicit caller decision. {@link BootStatsModule} publishes
 * the boot-duration holder so the feature endpoints can report it.
 */
@Module({
  imports: [
    BootStatsModule,
    BymaxConfigModule.forRootAsync({ useFactory: buildConfigModuleOptions }),
    ConfigTreeModule,
    MappingModule,
    AccessModule,
    DownstreamModule,
    ScopedModule,
    StrictDemoModule,
    HealthModule,
    BootLabModule,
    TestingCookbookModule,
  ],
})
export class AppModule {}
