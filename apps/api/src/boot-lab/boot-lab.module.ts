/**
 * @fileoverview Wires the Boot Lab feature. It provides the resolved runtime
 * options (the node executable, the compiled probe path resolved relative to
 * this module, the hard timeout, and the ring-buffer size), binds the real
 * child-process spawner behind its token, and registers the runner, run store,
 * orchestrating service, feature-flag guard, and controller. The typed
 * `ConfigService` the guard needs is provided globally by the config module.
 * @layer Module
 */

import { fileURLToPath } from 'node:url'

import { Module } from '@nestjs/common'
import type { Provider } from '@nestjs/common'

import { BootLabController } from './boot-lab.controller.js'
import { BootLabEnabledGuard } from './boot-lab.enabled.guard.js'
import { BootLabService } from './boot-lab.service.js'
import { BOOT_LAB_OPTIONS, PROBE_SPAWNER } from './boot-lab.tokens.js'
import type { BootLabOptions } from './boot-lab.tokens.js'
import { NodeProbeSpawner } from './node-probe-spawner.js'
import { ProbeRunnerService } from './probe-runner.service.js'
import { RunStoreService } from './run-store.service.js'

/** Hard timeout applied to every probe launch. */
const PROBE_TIMEOUT_MS = 10_000

/** Maximum number of runs retained in the ring buffer. */
const RUN_HISTORY_LIMIT = 50

/** Resolve the compiled probe path relative to this module's build location. */
function resolveProbeScriptPath(): string {
  return fileURLToPath(new URL('../../probes/boot-probe.js', import.meta.url))
}

/** Assemble the resolved runtime options for the Boot Lab services. */
function buildBootLabOptions(): BootLabOptions {
  return {
    nodeExecPath: process.execPath,
    probeScriptPath: resolveProbeScriptPath(),
    timeoutMs: PROBE_TIMEOUT_MS,
    historyLimit: RUN_HISTORY_LIMIT,
  }
}

/** Provider for the resolved runtime options. */
const bootLabOptionsProvider: Provider = {
  provide: BOOT_LAB_OPTIONS,
  useFactory: buildBootLabOptions,
}

/** Provider binding the real child-process spawner behind its seam token. */
const probeSpawnerProvider: Provider = {
  provide: PROBE_SPAWNER,
  useClass: NodeProbeSpawner,
}

/**
 * Feature module for the Boot Lab scenario surface and probe runner.
 */
@Module({
  controllers: [BootLabController],
  providers: [
    bootLabOptionsProvider,
    probeSpawnerProvider,
    ProbeRunnerService,
    RunStoreService,
    BootLabService,
    BootLabEnabledGuard,
  ],
})
export class BootLabModule {}
