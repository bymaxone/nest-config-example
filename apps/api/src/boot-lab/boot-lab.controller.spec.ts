/**
 * Unit tests for BootLabController.
 *
 * Layer: unit.
 * Goal: prove the HTTP surface returns 200 per outcome, 400 for a malformed body,
 * 403 when the feature flag is off, and 404 / 409 as the service signals them.
 * Mocks: the orchestrating service is a fake; a real guard reads a test config.
 */

import { ConfigService } from '@bymax-one/nest-config'
import { createTestConfig } from '@bymax-one/nest-config/testing'
import { ConflictException, NotFoundException } from '@nestjs/common'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { afterEach, describe, expect, it } from '@jest/globals'
import type { Server } from 'node:http'
import request from 'supertest'

import { envSchema } from '../config/env.schema.js'
import type { AppConfig } from '../config/env.schema.js'
import { BootLabController } from './boot-lab.controller.js'
import { BootLabEnabledGuard } from './boot-lab.enabled.guard.js'
import { BootLabService } from './boot-lab.service.js'
import type { BootLabRunView, ScenarioView } from './boot-lab.views.js'

/** The subset of the service the controller depends on. */
interface FakeService {
  listScenarios(): ScenarioView[]
  run(scenarioId: string): Promise<BootLabRunView>
  getRun(id: string): BootLabRunView
}

/** A canned success run view returned by the fake service. */
const SUCCESS_VIEW: BootLabRunView = {
  id: 'run-1',
  scenarioId: 'valid',
  startedAt: '2026-07-17T00:00:00.000Z',
  outcome: 'success',
  exitCode: 0,
  durationMs: 1,
  timedOut: false,
  detectedCodes: [],
  proofs: { expectedCodesMatched: true },
}

let app: INestApplication | undefined

/**
 * Build a real ConfigService with the Boot Lab flag set as requested.
 *
 * The boolean is applied to the synthesized output directly, because a `false`
 * override would be string-mapped and coerced back to `true`.
 */
function configWith(bootLab: boolean): ConfigService<AppConfig> {
  const base = createTestConfig(envSchema)
  return new ConfigService<AppConfig>({ ...base, features: { ...base.features, bootLab } })
}

/** Build an initialized app with the given flag state and fake service. */
async function buildApp(bootLab: boolean, service: Partial<FakeService>): Promise<Server> {
  const moduleRef = await Test.createTestingModule({
    controllers: [BootLabController],
    providers: [
      { provide: BootLabService, useValue: service },
      BootLabEnabledGuard,
      { provide: ConfigService, useValue: configWith(bootLab) },
    ],
  }).compile()
  app = moduleRef.createNestApplication()
  await app.init()
  return app.getHttpServer() as Server
}

afterEach(async () => {
  await app?.close()
  app = undefined
})

describe('BootLabController', () => {
  it('returns 200 and the scenario list when enabled', async () => {
    /**
     * Listing scenario. With the flag on, the scenarios route must return the
     * service's public metadata list with a 200.
     */
    const view: ScenarioView = {
      id: 'valid',
      title: 'Valid environment',
      description: 'ok',
      strict: false,
      expected: { exitClass: 'success', issueCodes: [] },
      plantsSecret: false,
    }
    const server = await buildApp(true, { listScenarios: () => [view] })

    const res = await request(server).get('/boot-lab/scenarios').expect(200)

    expect((res.body as ScenarioView[])[0]?.id).toBe('valid')
  })

  it('returns 200 and the run view for a valid run request', async () => {
    /**
     * Run scenario. A valid body must reach the service and return its view with
     * a 200, the success path the dashboard round-trips.
     */
    const server = await buildApp(true, { run: () => Promise.resolve(SUCCESS_VIEW) })

    const res = await request(server)
      .post('/boot-lab/run')
      .send({ scenarioId: 'valid' })
      .expect(200)

    expect((res.body as BootLabRunView).outcome).toBe('success')
  })

  it('returns 400 with a structured body for a malformed request', async () => {
    /**
     * Malformed scenario. A body missing scenarioId must be rejected by the pipe
     * with a value-free 400 before the service is ever called.
     */
    const server = await buildApp(true, {})

    const res = await request(server).post('/boot-lab/run').send({}).expect(400)

    expect((res.body as { error: { code: string } }).error.code).toBe('VALIDATION')
  })

  it('returns 403 for every route when the flag is disabled', async () => {
    /**
     * Disabled scenario. With features.bootLab off, the guard must block the
     * surface entirely, so even the scenarios route returns 403.
     */
    const server = await buildApp(false, { listScenarios: () => [] })

    await request(server).get('/boot-lab/scenarios').expect(403)
  })

  it('returns 404 when the service reports an unknown scenario', async () => {
    /**
     * Unknown-scenario scenario. A NotFoundException from the service must surface
     * as a 404 to the client.
     */
    const server = await buildApp(true, {
      run: () => Promise.reject(new NotFoundException('unknown scenario')),
    })

    await request(server).post('/boot-lab/run').send({ scenarioId: 'nope' }).expect(404)
  })

  it('returns 409 when the runner is busy', async () => {
    /**
     * Busy scenario. A ConflictException from the service must surface as a 409,
     * the single-flight rejection the client can retry.
     */
    const server = await buildApp(true, {
      run: () => Promise.reject(new ConflictException('a probe run is already in progress')),
    })

    await request(server).post('/boot-lab/run').send({ scenarioId: 'valid' }).expect(409)
  })

  it('returns 200 and the run view for a run lookup', async () => {
    /**
     * Lookup scenario. The runs route must return the service's stored view with
     * a 200 so the dashboard can poll a run by id.
     */
    const server = await buildApp(true, { getRun: () => SUCCESS_VIEW })

    const res = await request(server).get('/boot-lab/runs/run-1').expect(200)

    expect((res.body as BootLabRunView).id).toBe('run-1')
  })
})
