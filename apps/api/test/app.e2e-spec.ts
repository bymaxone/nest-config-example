/**
 * End-to-end boot smoke for the API.
 *
 * Layer: e2e.
 * Goal: prove the app boots from an injected source and serves the three
 * read-only endpoints with the documented behavior (health shape, masked
 * secret, legacy-override mapping row).
 * Mocks: none; a complete valid source is injected through the real module.
 */

import 'reflect-metadata'

import type { Server } from 'node:http'

import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals'
import request from 'supertest'

import type { MappingRow } from '../src/mapping/mapping.service.js'
import { createTestApp, E2E_DB_URL } from './helpers/create-test-app.js'

describe('API boot smoke (e2e)', () => {
  let app: INestApplication
  let server: Server

  beforeAll(async () => {
    app = await createTestApp()
    server = app.getHttpServer() as Server
  })

  afterAll(async () => {
    await app.close()
  })

  it('serves GET /health with a numeric validation duration and served count', async () => {
    /**
     * Health scenario. A booted app must report `up`, a numeric boot-recorded
     * validation duration, and a served count of at least one, proving the boot
     * stats reached the endpoint.
     */
    const res = await request(server).get('/health').expect(200)
    const body = res.body as {
      status: string
      validationDurationMs: number
      servedRequests: number
    }

    expect(body.status).toBe('up')
    expect(typeof body.validationDurationMs).toBe('number')
    expect(body.servedRequests).toBeGreaterThanOrEqual(1)
  })

  it('masks the secret on GET /config/tree while keeping real values', async () => {
    /**
     * Masking scenario. The tree endpoint must hide `auth.jwtSecret` by app
     * policy while returning the injected `database.url` unchanged, proving
     * masking is applied on the real frozen config.
     */
    const res = await request(server).get('/config/tree').expect(200)
    const body = res.body as { auth: { jwtSecret: string }; database: { url: string } }

    expect(body.auth.jwtSecret).toBe('********')
    expect(body.database.url).toBe(E2E_DB_URL)
  })

  it('flags the legacy override row on GET /config/mapping', async () => {
    /**
     * Mapping scenario. The mapping must expose `database.url` under its legacy
     * `DB_CONNECTION_STRING` name with the override flag set, the highlight that
     * the Mapping Explorer depends on.
     */
    const res = await request(server).get('/config/mapping').expect(200)
    const rows = res.body as MappingRow[]
    const overrideRow = rows.find((row) => row.variable === 'DB_CONNECTION_STRING')

    expect(overrideRow).toMatchObject({ path: 'database.url', overridden: true })
  })
})
