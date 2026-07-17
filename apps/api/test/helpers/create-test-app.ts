/**
 * @fileoverview Builds the API for end-to-end tests. It mirrors the production
 * module graph but feeds a complete, valid source through the library's `source`
 * option instead of the process environment, so the boot smoke exercises the
 * real registration and feature modules without ever mutating `process.env`.
 * @layer testing
 */

import { BymaxConfigModule } from '@bymax-one/nest-config'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'

import { AccessModule } from '../../src/access/access.module.js'
import { BootStatsModule } from '../../src/common/boot-stats.module.js'
import { envSchema } from '../../src/config/env.schema.js'
import { ConfigTreeModule } from '../../src/config-tree/config-tree.module.js'
import { DownstreamModule } from '../../src/downstream/downstream.module.js'
import { HealthModule } from '../../src/health/health.module.js'
import { MappingModule } from '../../src/mapping/mapping.module.js'
import { ScopedModule } from '../../src/scoped/scoped.module.js'
import { StrictDemoModule } from '../../src/strict-demo/strict-demo.module.js'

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

/**
 * Compile and initialize the API with an injected, valid source.
 *
 * Registers the same feature modules the production root does, but resolves the
 * config source from an explicit record so the test never touches the process
 * environment. The application is initialized, not listening, so supertest can
 * drive it through the in-memory HTTP server.
 *
 * @returns The initialized Nest application.
 */
export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [
      BootStatsModule,
      BymaxConfigModule.forRootAsync({
        useFactory: () => ({ schema: envSchema, source: buildTestSource() }),
      }),
      ConfigTreeModule,
      MappingModule,
      AccessModule,
      DownstreamModule,
      ScopedModule,
      StrictDemoModule,
      HealthModule,
    ],
  }).compile()

  const app = moduleRef.createNestApplication()
  await app.init()
  return app
}
