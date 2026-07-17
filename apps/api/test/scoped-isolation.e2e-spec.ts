/**
 * Scoped module isolation e2e.
 *
 * Layer: e2e.
 * Goal: prove `BymaxConfigModule.forRoot({ isGlobal: false })` honestly, from
 * inside the booted app. Registering the scoped config non-globally gives
 * `ScopedModule` its own `ConfigService` binding, contained in its own subtree
 * rather than merged into the application's global one. The observable
 * consequence is that the live injector holds two DISTINCT `ConfigService`
 * instances under the same class token: the app's global one, which exposes the
 * application schema (`database`, ...) and never carries `scopedDemo`, and the
 * module-local one `ScopedModule` reads from, which exposes only the
 * `scopedDemo` namespace with its schema defaults. A global registration would
 * have collapsed the token onto a single shared instance with no such split.
 * Mocks: none; the real app boots from an injected valid source and both
 * `ConfigService` instances are pulled straight out of its live injector.
 */

import 'reflect-metadata'

import type { Server } from 'node:http'

import { ConfigService } from '@bymax-one/nest-config'
import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals'
import request from 'supertest'

import type { AppConfig } from '../src/config/env.schema.js'
import { createTestApp } from './helpers/create-test-app.js'

/** Whether a resolved config instance exposes the scoped demonstration namespace. */
function hasScopedDemo(config: ConfigService<AppConfig>): boolean {
  return 'scopedDemo' in config.getAll()
}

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

  it('registers the scoped ConfigService as a distinct instance from the global one', () => {
    /**
     * Scoping proof. Enumerating every `ConfigService` bound under the class
     * token yields exactly two instances: the module-local one `ScopedModule`
     * reads (the only one exposing `scopedDemo`, with its defaults) and the
     * app's global one (exposing the application schema and never `scopedDemo`).
     * They are different objects, which is precisely the module boundary that
     * `isGlobal: false` creates; a global registration would have exposed a
     * single shared instance under the same token instead.
     */
    const instances = app.get<ConfigService<AppConfig>>(ConfigService, { each: true })
    expect(instances).toHaveLength(2)

    const scopedConfig = instances.find((config) => hasScopedDemo(config))
    const globalConfig = instances.find((config) => !hasScopedDemo(config))

    if (scopedConfig === undefined || globalConfig === undefined) {
      throw new Error('expected one scoped and one global ConfigService instance')
    }

    expect(scopedConfig).not.toBe(globalConfig)
    expect(scopedConfig.getAll()).toStrictEqual({
      scopedDemo: { label: 'scoped-demo', ttlSeconds: 60 },
    })

    const globalKeys = Object.keys(globalConfig.getAll())
    expect(globalKeys).toContain('database')
    expect(globalKeys).not.toContain('scopedDemo')
  })
})
