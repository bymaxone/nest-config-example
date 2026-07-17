/**
 * Access query validation e2e.
 *
 * Layer: e2e.
 * Goal: prove the shared Zod pipe guards the `path` query of the typed access
 * reads. A valid dot-path still resolves through the service (behavior for good
 * paths is unchanged), while a missing, empty, or whitespace-only `path` is
 * rejected with the structured, value-free 400 before the service ever runs, so
 * an absent query is a bad request rather than a confusing not-found.
 * Mocks: none; the real app boots from an injected valid source.
 */

import 'reflect-metadata'

import type { Server } from 'node:http'

import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals'
import request from 'supertest'

import { createTestApp } from './helpers/create-test-app.js'

/** The response body of a rejected access read: the shared validation shape. */
interface ValidationErrorBody {
  readonly error: { readonly code: string }
}

describe('access query validation (e2e)', () => {
  let app: INestApplication
  let server: Server

  beforeAll(async () => {
    app = await createTestApp()
    server = app.getHttpServer() as Server
  })

  afterAll(async () => {
    await app.close()
  })

  it('resolves GET /access/get for a valid path', async () => {
    /**
     * Positive scenario. A well-formed, whitelisted `path` still resolves to its
     * value and runtime type, so the added guard never weakens valid reads.
     */
    const res = await request(server).get('/access/get').query({ path: 'database.url' }).expect(200)
    const body = res.body as { path: string; runtimeType: string }

    expect(body.path).toBe('database.url')
    expect(body.runtimeType).toBe('string')
  })

  it('rejects GET /access/get with a missing path', async () => {
    /**
     * Missing-query scenario. With no `path` at all the pipe rejects the request
     * with the structured 400, instead of the service seeing `undefined`.
     */
    const res = await request(server).get('/access/get').expect(400)

    expect((res.body as ValidationErrorBody).error.code).toBe('VALIDATION')
  })

  it('rejects GET /access/get with an empty path', async () => {
    /**
     * Empty-query scenario. An explicit but empty `path` fails the non-empty
     * constraint and is rejected with the same structured 400.
     */
    const res = await request(server).get('/access/get').query({ path: '' }).expect(400)

    expect((res.body as ValidationErrorBody).error.code).toBe('VALIDATION')
  })

  it('rejects GET /access/get with a whitespace-only path', async () => {
    /**
     * Whitespace scenario. A blank `path` is trimmed to empty and rejected, so
     * incidental whitespace never reaches the whitelist lookup.
     */
    const res = await request(server).get('/access/get').query({ path: '   ' }).expect(400)

    expect((res.body as ValidationErrorBody).error.code).toBe('VALIDATION')
  })

  it('rejects GET /access/get with an oversized path', async () => {
    /**
     * Oversized scenario. Input far longer than any real dot-path is rejected
     * with the structured 400 at the DTO layer, so it never reaches the
     * whitelist lookup nor gets reflected in a not-found message.
     */
    const oversized = `server.${'x'.repeat(200)}`
    const res = await request(server).get('/access/get').query({ path: oversized }).expect(400)

    expect((res.body as ValidationErrorBody).error.code).toBe('VALIDATION')
  })

  it('rejects GET /access/get with a malformed non-dotted path', async () => {
    /**
     * Malformed scenario. A bare identifier lacks the two-level dotted shape of
     * a real path and is a bad request, distinct from a well-formed unknown path
     * that resolves to a not-found.
     */
    const res = await request(server).get('/access/get').query({ path: 'server' }).expect(400)

    expect((res.body as ValidationErrorBody).error.code).toBe('VALIDATION')
  })

  it('rejects GET /access/has with a missing path', async () => {
    /**
     * Presence-guard scenario. The `has` read shares the same pipe, so a missing
     * `path` is a bad request there too rather than a defined/undefined answer.
     */
    const res = await request(server).get('/access/has').expect(400)

    expect((res.body as ValidationErrorBody).error.code).toBe('VALIDATION')
  })
})
