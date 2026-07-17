/**
 * @fileoverview Builds the API for end-to-end tests. It mirrors the production
 * module graph, including the Boot Lab and cookbook features, but feeds a
 * complete, valid source through the library's `source` option instead of the
 * process environment, so the suites exercise the real registration and feature
 * modules without ever mutating `process.env`. Callers may layer source
 * overrides (for example to disable a feature flag) and swap the probe spawner
 * seam for a deterministic fake, so a run never launches a real child process
 * unless the test asks for one.
 * @layer testing
 */

import { BymaxConfigModule } from '@bymax-one/nest-config'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'

import { AccessModule } from '../../src/access/access.module.js'
import { BootLabModule } from '../../src/boot-lab/boot-lab.module.js'
import { PROBE_SPAWNER } from '../../src/boot-lab/boot-lab.tokens.js'
import type { ProbeSpawner } from '../../src/boot-lab/boot-lab.tokens.js'
import { BootStatsModule } from '../../src/common/boot-stats.module.js'
import { envSchema } from '../../src/config/env.schema.js'
import { ConfigTreeModule } from '../../src/config-tree/config-tree.module.js'
import { DownstreamModule } from '../../src/downstream/downstream.module.js'
import { HealthModule } from '../../src/health/health.module.js'
import { MappingModule } from '../../src/mapping/mapping.module.js'
import { ScopedModule } from '../../src/scoped/scoped.module.js'
import { StrictDemoModule } from '../../src/strict-demo/strict-demo.module.js'
import { TestingCookbookModule } from '../../src/testing-cookbook/testing-cookbook.module.js'

/** The connection string the e2e boot validates against (never dialed). */
export const E2E_DB_URL = 'postgres://localhost:5432/example'

/** A complete, valid source with every required leaf supplied explicitly. */
function buildTestSource(): Record<string, string> {
  return {
    DB_CONNECTION_STRING: E2E_DB_URL,
    REDIS_URL: 'redis://localhost:6379',
    AUTH_JWT_SECRET: 'e2e-only-fake-jwt-secret-00000000000000',
    MAIL_FROM: 'noreply@example.com',
  }
}

/** Optional shaping of the test app: source overrides and a probe-spawner swap. */
export interface TestAppOptions {
  /** Extra source entries merged over the valid base, for example to flip a flag. */
  readonly sourceOverrides?: Record<string, string>
  /** A deterministic spawner replacing the real child-process seam. */
  readonly spawner?: ProbeSpawner
}

/**
 * Compile and initialize the API with an injected, valid source.
 *
 * Registers the same feature modules the production root does, but resolves the
 * config source from an explicit record so the test never touches the process
 * environment. The application is initialized, not listening, so supertest can
 * drive it through the in-memory HTTP server.
 *
 * @param options - Optional source overrides and a probe-spawner replacement.
 * @returns The initialized Nest application.
 */
export async function createTestApp(options: TestAppOptions = {}): Promise<INestApplication> {
  const source = { ...buildTestSource(), ...options.sourceOverrides }
  const builder = Test.createTestingModule({
    imports: [
      BootStatsModule,
      BymaxConfigModule.forRootAsync({
        useFactory: () => ({ schema: envSchema, source }),
      }),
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

  if (options.spawner !== undefined) {
    builder.overrideProvider(PROBE_SPAWNER).useValue(options.spawner)
  }

  const moduleRef = await builder.compile()
  const app = moduleRef.createNestApplication()
  await app.init()
  return app
}
