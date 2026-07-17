/**
 * @fileoverview The service bootstrap. It measures how long application
 * creation takes, which is when the library validates the environment exactly
 * once, records that duration for the health and metadata endpoints, enables
 * shutdown hooks, and listens on the validated port. Configuration validation
 * happens inside `NestFactory.create`, so an invalid environment throws here,
 * before any port is bound, and the bootstrap prints the value-free report and
 * exits non-zero.
 * @layer Bootstrap
 */

import 'reflect-metadata'

import { NestFactory } from '@nestjs/core'

import { recordValidationDuration } from './common/boot-stats.js'
import { AppModule } from './app.module.js'
import { ConfigTreeService } from './config-tree/config-tree.service.js'

/** Round a duration to microsecond precision for a stable, readable metric. */
function roundMs(durationMs: number): number {
  return Math.round(durationMs * 1000) / 1000
}

/**
 * Create the application, record the validation duration, and start listening.
 *
 * The time spanning `NestFactory.create` covers the single configuration
 * validation pass; it is recorded before the port is bound so `/health` and
 * `/config/meta` can report it. Shutdown hooks are enabled so the process
 * terminates cleanly on `SIGTERM`/`SIGINT`. CORS is open to any origin
 * because apps/web calls this API directly, cross-origin, from the browser;
 * this is safe here because the API is entirely stateless (no cookies, no
 * sessions, `credentials` stays off) and serves no real secret, matching the
 * "everything here is fake" security posture documented for this reference app.
 */
async function bootstrap(): Promise<void> {
  const startedAt = performance.now()
  const app = await NestFactory.create(AppModule)
  recordValidationDuration(roundMs(performance.now() - startedAt))

  app.enableShutdownHooks()
  app.enableCors({ origin: true, methods: ['GET', 'POST'] })

  // Read the validated port through a service resolved by its own unique token.
  // The scoped demonstration module registers a second, non-global ConfigService
  // whose schema has no server.port, which shadows a container-wide ConfigService
  // lookup; resolving ConfigTreeService instead reads the globally injected
  // ConfigService the rest of the app uses.
  const port = app.get(ConfigTreeService).getServerPort()
  await app.listen(port)
}

void bootstrap().catch((error: unknown) => {
  // A failed configuration validation lands here before any port is bound. The
  // thrown report is value-free by contract; print it and exit non-zero.
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
