/**
 * @fileoverview A tiny, independent `defineEnv` schema for the scoped module
 * registration demonstration. Both leaves declare a default, so this schema
 * never introduces a new required environment variable: the scoped module
 * boots from the same process environment as the rest of the application, it
 * simply owns its own small namespace and its own module-scoped registration.
 * @layer Config
 */

import { defineEnv } from '@bymax-one/nest-config'
import { z } from 'zod'

/**
 * The validated configuration schema for the scoped demonstration module.
 *
 * Registered through `BymaxConfigModule.forRoot({ schema: scopedEnvSchema,
 * isGlobal: false })`, so its `ConfigService` binding is visible only within
 * `ScopedModule` and whatever explicitly imports it, contrasted with the
 * application's own globally registered configuration.
 */
export const scopedEnvSchema = defineEnv({
  scopedDemo: z.object({
    label: z.string().default('scoped-demo'),
    ttlSeconds: z.coerce.number().int().positive().default(60),
  }),
})

/** The inferred, validated configuration type for the scoped demonstration. */
export type ScopedConfig = typeof scopedEnvSchema.infer
