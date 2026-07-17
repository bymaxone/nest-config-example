/**
 * Scoped module isolation e2e.
 *
 * Layer: e2e.
 * Goal: prove the `isGlobal: false` scoping honestly, matrix row 12. Inside
 * the app, `ScopedModule` serves `/scoped/info` from its own module-local
 * `ConfigService`. Outside it, a module that injects `ConfigService` without
 * importing `ScopedModule` cannot resolve the token: had `ScopedModule`
 * registered globally (the library default), that same compilation would
 * succeed, so the failure is the direct, observable consequence of
 * `isGlobal: false`.
 * Mocks: none; the positive case boots the real app, the negative case
 * compiles a minimal, deliberately isolated probe module.
 */

import 'reflect-metadata'

import type { Server } from 'node:http'

import { ConfigService } from '@bymax-one/nest-config'
import type { INestApplication } from '@nestjs/common'
import { Inject, Injectable, Module } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals'
import { Test } from '@nestjs/testing'
import request from 'supertest'

import type { ScopedConfig } from '../src/scoped/scoped-env.schema.js'
import { createTestApp } from './helpers/create-test-app.js'

/** Injects the scoped ConfigService with no import of ScopedModule at all. */
@Injectable()
class OutsideProbeService {
  public constructor(@Inject(ConfigService) private readonly config: ConfigService<ScopedConfig>) {}

  /** Never reached: compilation must fail before this service is instantiated. */
  public readLabel(): string {
    return this.config.get('scopedDemo.label')
  }
}

/** A minimal module declaring only the probe service, deliberately isolated. */
@Module({ providers: [OutsideProbeService] })
class OutsideProbeModule {}

describe('scoped module isolation (e2e)', () => {
  let app: INestApplication
  let server: Server

  beforeAll(async () => {
    app = await createTestApp()
    server = app.getHttpServer() as Server
  })

  afterAll(async () => {
    await app.close()
  })

  it('serves GET /scoped/info from inside the app', async () => {
    /**
     * Positive scenario. `ScopedModule` is part of the app graph, so its own
     * module-local `ConfigService` resolves and the endpoint serves the
     * schema-defaulted values.
     */
    const res = await request(server).get('/scoped/info').expect(200)
    const body = res.body as { label: string; ttlSeconds: number }

    expect(body.label).toBe('scoped-demo')
    expect(body.ttlSeconds).toBe(60)
  })

  it('rejects compiling a module that injects the scoped ConfigService without importing ScopedModule', async () => {
    /**
     * Negative scenario (matrix row 12). `OutsideProbeModule` never imports
     * `ScopedModule`, and nothing in this isolated testing module registers
     * any `BymaxConfigModule` at all, so `ConfigService` cannot resolve.
     * `isGlobal: false` is exactly why this module boundary is real: a
     * globally registered config module would have made this same probe
     * succeed regardless of imports.
     */
    await expect(
      Test.createTestingModule({ imports: [OutsideProbeModule] }).compile(),
    ).rejects.toThrow(/ConfigService/)
  })
})
