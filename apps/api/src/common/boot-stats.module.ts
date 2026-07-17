/**
 * @fileoverview A global module that publishes the shared boot-statistics
 * holder under the `BOOT_STATS` token, so any feature module can inject the
 * recorded validation duration without importing this module explicitly. It
 * registers the holder by value; the bootstrap fills in the measured duration
 * after creation.
 * @layer Module
 */

import { Global, Module } from '@nestjs/common'

import { BOOT_STATS, bootStats } from './boot-stats.js'

/**
 * Global provider of the {@link BOOT_STATS} holder.
 *
 * Marked global so the health and metadata modules resolve the token without a
 * local import. The provider is a value binding to the single shared holder,
 * which the bootstrap mutates once with the measured duration.
 */
@Global()
@Module({
  providers: [{ provide: BOOT_STATS, useValue: bootStats }],
  exports: [BOOT_STATS],
})
export class BootStatsModule {}
