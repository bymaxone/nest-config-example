/**
 * @fileoverview The application's own environment schema, built with the
 * library's `defineEnv` two-level convention: top-level namespaces, each an
 * object of environment-derived leaves. It is the primary demonstration corpus
 * of `@bymax-one/nest-config` and the copy-paste reference every downstream
 * consumer follows: coercion for the string-shaped source, per-leaf defaults, a
 * legacy-name override via `.meta({ env })`, an optional leaf, and a group
 * nested one level deeper than the two-level dot-path inference to make that
 * boundary visible rather than hidden.
 * @layer Config
 */

import { defineEnv } from '@bymax-one/nest-config'
import { z } from 'zod'

/**
 * A group nested one level below the `namespace.leaf` convention.
 *
 * It validates like any other leaf, but `ConfigService.get` dot-path inference
 * stops at two levels, so `nested.diagnostics` resolves through `get`/`getAll`
 * while `nested.diagnostics.level` is reachable only by reading the object from
 * `getAll()`. The object carries a fully resolved default so the leaf populates
 * without a dedicated environment variable: the library maps it to the single
 * `NESTED_DIAGNOSTICS` name and never descends into the deeper keys.
 */
export const diagnostics = z
  .object({
    level: z.enum(['off', 'basic', 'verbose']).default('basic'),
    sampleRate: z.coerce.number().min(0).max(1).default(0.1),
  })
  .default({ level: 'basic', sampleRate: 0.1 })

/**
 * The validated configuration schema for this service.
 *
 * Every leaf reads a `SCREAMING_SNAKE_CASE` variable derived from its path
 * (`server.port` reads `SERVER_PORT`), except `database.url`, which preserves a
 * legacy name through `.meta({ env: 'DB_CONNECTION_STRING' })`. Coercion is
 * explicit on numeric and boolean leaves because the source arrives as strings.
 */
export const envSchema = defineEnv({
  server: z.object({
    port: z.coerce.number().int().min(1).max(65535).default(3001),
    env: z.enum(['development', 'test', 'production']).default('development'),
  }),
  database: z.object({
    url: z.url().meta({ env: 'DB_CONNECTION_STRING' }),
    poolMax: z.coerce.number().int().positive().default(10),
  }),
  redis: z.object({
    url: z.url(),
  }),
  auth: z.object({
    jwtSecret: z.string().min(32),
    accessTtlSeconds: z.coerce.number().int().positive().default(900),
  }),
  mail: z.object({
    from: z.email(),
    replyTo: z.email().optional(),
  }),
  features: z.object({
    bootLab: z.coerce.boolean().default(true),
    strictDemo: z.coerce.boolean().default(true),
  }),
  log: z.object({
    level: z.enum(['trace', 'debug', 'info', 'warn', 'error']).default('info'),
  }),
  nested: z.object({
    diagnostics,
  }),
})

/**
 * The inferred, validated configuration type for this service.
 *
 * Extracted through the schema's phantom `infer` accessor and used everywhere a
 * typed `ConfigService<AppConfig>` or frozen config object is consumed.
 */
export type AppConfig = typeof envSchema.infer
