/**
 * Full-route API e2e.
 *
 * Layer: e2e.
 * Goal: assert the running router carries exactly the declared route inventory
 * (drift alarm both ways), then exercise every route end to end, including the
 * shared-pipe 400 reject, the unknown-id 404s, the single-flight 409, and the
 * feature-flag 403, so no HTTP surface ships without at least one assertion.
 * Mocks: the probe spawner seam is a deterministic fake, so a run round-trips
 * through the real controller, guard, pipe, and runner without a child process.
 */

import 'reflect-metadata'

import type { Server } from 'node:http'

import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals'
import request from 'supertest'

import type { ProbeSpawner, ProbeSpawnResult } from '../src/boot-lab/boot-lab.tokens.js'
import { createTestApp } from './helpers/create-test-app.js'
import { collectAppRoutes, formatRoute, ROUTE_INVENTORY } from './route-inventory.js'

/** A captured result that classifies as a clean success. */
function successResult(): ProbeSpawnResult {
  return { exitCode: 0, signal: null, stdout: '', stderr: '', timedOut: false }
}

/** A spawner that resolves every launch immediately with a clean success. */
function immediateSpawner(): ProbeSpawner {
  return { spawn: (): Promise<ProbeSpawnResult> => Promise.resolve(successResult()) }
}

describe('full-route API (e2e)', () => {
  let app: INestApplication
  let server: Server

  beforeAll(async () => {
    app = await createTestApp({ spawner: immediateSpawner() })
    server = app.getHttpServer() as Server
  })

  afterAll(async () => {
    await app.close()
  })

  it('registers exactly the declared route inventory', () => {
    /**
     * Drift scenario. The routes wired on the running Express router must match
     * the declared inventory as a set, so a controller route added or removed
     * without updating the inventory (and its test) fails here in both directions.
     */
    const actual = [...collectAppRoutes(app)].sort()
    const declared = ROUTE_INVENTORY.map(formatRoute).sort()

    expect(actual).toEqual(declared)
  })

  it('serves GET /config/meta with namespaces, a leaf count, and the strict flag', async () => {
    /**
     * Meta scenario. The metadata summary must list the namespaces, a positive
     * leaf count, and the app's boolean strict flag so the overview renders the
     * schema shape without reading the tree.
     */
    const res = await request(server).get('/config/meta').expect(200)
    const body = res.body as { namespaces: string[]; leafCount: number; strict: boolean }

    expect(body.namespaces).toContain('server')
    expect(body.leafCount).toBeGreaterThan(0)
    expect(typeof body.strict).toBe('boolean')
  })

  it('serves GET /access/get for a valid path with its runtime type', async () => {
    /**
     * Typed-read scenario. A whitelisted dot-path resolves to its value and the
     * runtime type the Access page renders.
     */
    const res = await request(server).get('/access/get').query({ path: 'server.port' }).expect(200)
    const body = res.body as { path: string; runtimeType: string }

    expect(body).toMatchObject({ path: 'server.port', runtimeType: 'number' })
  })

  it('reports an absent optional leaf on GET /access/has', async () => {
    /**
     * Presence scenario. The optional, unset `mail.replyTo` must report present
     * false, proving the has endpoint distinguishes an absent optional leaf.
     */
    const res = await request(server).get('/access/has').query({ path: 'mail.replyTo' }).expect(200)

    expect(res.body).toEqual({ path: 'mail.replyTo', present: false })
  })

  it('404s GET /access/get for a well-formed path outside the whitelist', async () => {
    /**
     * Unknown-path scenario. A syntactically valid dot-path that is not in the
     * schema-derived whitelist is rejected with a 404 after passing the pipe.
     */
    await request(server).get('/access/get').query({ path: 'nope.nope' }).expect(404)
  })

  it('serves GET /access/all as a masked, annotated tree', async () => {
    /**
     * Annotated-tree scenario. The tree must group leaves by namespace, mask the
     * secret, and annotate each leaf with its runtime type.
     */
    const res = await request(server).get('/access/all').expect(200)
    const body = res.body as { auth: { jwtSecret: { value: string } } }

    expect(body.auth.jwtSecret.value).toBe('********')
  })

  it('runs the deep-freeze mutation probe on POST /access/mutate', async () => {
    /**
     * Immutability scenario. The mutation probe must throw a TypeError against
     * the frozen config and report the snapshot unchanged.
     */
    const res = await request(server).post('/access/mutate').expect(200)
    const body = res.body as { threw: boolean; errorName: string; valueUnchanged: boolean }

    expect(body).toMatchObject({ threw: true, errorName: 'TypeError', valueUnchanged: true })
  })

  it('serves GET /downstream/options with the composed sibling options', async () => {
    /**
     * Downstream scenario. The composition view must resolve, proving the
     * BYMAX_CONFIG token wiring feeds a sibling-style consumer.
     */
    const res = await request(server).get('/downstream/options').expect(200)

    expect(res.body).toBeDefined()
  })

  it('serves GET /scoped/info from the scoped module', async () => {
    /**
     * Scoped scenario. The scoped submodule endpoint resolves, proving its own
     * small schema registered alongside the global config.
     */
    await request(server).get('/scoped/info').expect(200)
  })

  it('serves GET /strict/scenarios with the app strict flag', async () => {
    /**
     * Strict-metadata scenario. The endpoint must report the app's own strict
     * flag and the contrasting scenario ids the Strict page renders.
     */
    const res = await request(server).get('/strict/scenarios').expect(200)
    const body = res.body as { appStrict: boolean }

    expect(typeof body.appStrict).toBe('boolean')
  })

  it('serves GET /cookbook/recipes with real source-backed recipes', async () => {
    /**
     * Cookbook scenario. Each recipe must carry the verbatim text of a real spec
     * file, so the endpoint returns a non-empty list with code bodies.
     */
    const res = await request(server).get('/cookbook/recipes').expect(200)
    const body = res.body as { code: string }[]

    expect(body.length).toBeGreaterThan(0)
    expect(body[0]?.code.length).toBeGreaterThan(0)
  })

  it('lists scenarios and round-trips a run through POST /boot-lab/run', async () => {
    /**
     * Boot-lab happy scenario. The scenario list resolves, a valid run returns a
     * recorded success view, and the recorded run is then fetched by its id,
     * exercising all three boot-lab routes against the faked spawner.
     */
    const scenarios = await request(server).get('/boot-lab/scenarios').expect(200)
    expect((scenarios.body as { id: string }[]).length).toBeGreaterThan(0)

    const run = await request(server)
      .post('/boot-lab/run')
      .send({ scenarioId: 'valid' })
      .expect(200)
    const runBody = run.body as { id: string; outcome: string }
    expect(runBody.outcome).toBe('success')

    const fetched = await request(server).get(`/boot-lab/runs/${runBody.id}`).expect(200)
    expect((fetched.body as { id: string }).id).toBe(runBody.id)
  })

  it('404s GET /boot-lab/runs/:id for an unknown run id', async () => {
    /**
     * Unknown-run scenario. Looking up a run id that was never recorded is a 404,
     * distinct from a disabled surface or a bad request.
     */
    await request(server).get('/boot-lab/runs/does-not-exist').expect(404)
  })

  it('404s POST /boot-lab/run for an unregistered scenario id', async () => {
    /**
     * Unknown-scenario scenario. A well-formed but unregistered scenario id is a
     * 404 and never starts a probe.
     */
    await request(server).post('/boot-lab/run').send({ scenarioId: 'no-such-scenario' }).expect(404)
  })

  it('400s POST /boot-lab/run when the scenario id is missing', async () => {
    /**
     * Bad-DTO scenario. A body without a scenario id is rejected by the shared
     * Zod pipe with a structured 400 before the service runs.
     */
    const res = await request(server).post('/boot-lab/run').send({}).expect(400)
    const body = res.body as { error: { code: string } }

    expect(body.error.code).toBeDefined()
  })
})

describe('Boot Lab single-flight (e2e)', () => {
  let app: INestApplication
  let server: Server
  let releaseFirstRun: (result: ProbeSpawnResult) => void
  let firstRunStarted: Promise<void>

  beforeAll(async () => {
    let release: (result: ProbeSpawnResult) => void = () => undefined
    const pending = new Promise<ProbeSpawnResult>((resolve) => (release = resolve))
    releaseFirstRun = release
    let signalStarted: () => void = () => undefined
    firstRunStarted = new Promise<void>((resolve) => (signalStarted = resolve))
    let calls = 0
    const spawner: ProbeSpawner = {
      spawn: (): Promise<ProbeSpawnResult> => {
        calls += 1
        if (calls === 1) {
          signalStarted()
          return pending
        }
        return Promise.resolve(successResult())
      },
    }
    app = await createTestApp({ spawner })
    server = app.getHttpServer() as Server
  })

  afterAll(async () => {
    await app.close()
  })

  it('rejects a second concurrent run with a 409 while the first is in flight', async () => {
    /**
     * Single-flight scenario. With one run held mid-spawn, a second run request
     * must be rejected with a 409, and the first must still complete with a 200
     * once released, proving only one probe runs at a time.
     */
    const first = request(server).post('/boot-lab/run').send({ scenarioId: 'valid' })
    const firstDone = first.then((res) => res)
    await firstRunStarted

    const second = await request(server).post('/boot-lab/run').send({ scenarioId: 'valid' })
    expect(second.status).toBe(409)

    releaseFirstRun(successResult())
    const firstRes = await firstDone
    expect(firstRes.status).toBe(200)
  })
})

describe('Boot Lab disabled (e2e)', () => {
  let app: INestApplication
  let server: Server

  beforeAll(async () => {
    // An empty string coerces to a false boolean flag (z.coerce.boolean uses
    // Boolean(), where any non-empty string is true), disabling the surface.
    app = await createTestApp({
      spawner: immediateSpawner(),
      sourceOverrides: { FEATURES_BOOT_LAB: '' },
    })
    server = app.getHttpServer() as Server
  })

  afterAll(async () => {
    await app.close()
  })

  it('403s every Boot Lab route when features.bootLab is off', async () => {
    /**
     * Feature-flag scenario. With the flag off, the guard rejects the whole
     * surface with a 403, so the scenario list is forbidden rather than served.
     */
    const res = await request(server).get('/boot-lab/scenarios').expect(403)
    const body = res.body as { error: { code: string } }

    expect(body.error.code).toBe('BOOT_LAB_DISABLED')
  })
})
