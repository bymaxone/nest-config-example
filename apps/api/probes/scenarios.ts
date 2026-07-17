/**
 * @fileoverview The statically defined Boot Lab scenario registry. Each scenario
 * pairs a `defineEnv` schema with a curated, string-shaped source record and the
 * outcome the library must produce, expressed as data so the runner and the e2e
 * tier assert every case mechanically. Nothing here is derived from user input:
 * the HTTP surface accepts a scenario id and looks it up in this frozen table,
 * so no external schema, environment content, or code ever reaches a probe.
 * @layer Config
 */

import { defineEnv } from '@bymax-one/nest-config'
import type { EnvSchema } from '@bymax-one/nest-config'
import { z } from 'zod'

/**
 * The exit classification a scenario is expected to produce.
 *
 * `success` means the probe validated cleanly and exited zero; `validation`
 * means the library rejected the source and the probe exited non-zero after
 * printing its aggregated, value-free report.
 */
export type ProbeExitClass = 'success' | 'validation'

/** The three machine-readable issue codes the library can attach to a report. */
export type ProbeIssueCode =
  'BYMAX_CONFIG_MISSING' | 'BYMAX_CONFIG_INVALID' | 'BYMAX_CONFIG_UNKNOWN_KEY'

/**
 * The mechanically assertable outcome a scenario declares up front.
 *
 * The runner and the e2e tier compare the captured run against these fields, so
 * a drift between the demonstration and the library's real behavior fails a
 * test rather than silently rotting.
 */
export interface ProbeExpectation {
  /** The exit classification the probe must reach. */
  readonly exitClass: ProbeExitClass
  /** The distinct issue codes the report must carry, sorted for stable equality. */
  readonly issueCodes: readonly ProbeIssueCode[]
  /** The exact number of aggregated issues, when the count is part of the proof. */
  readonly issueCount?: number
  /** A recognizable fake secret planted in the source to prove it never leaks. */
  readonly plantedSecret?: string
}

/**
 * One curated Boot Lab scenario: a schema, a source, and its expected outcome.
 *
 * The `source` is the exact record the runner hands the child process as its
 * whole environment, and the probe validates it through the library. Secret
 * values here are obviously fake, present only to prove the report never echoes
 * them.
 */
export interface ProbeScenario {
  /** Stable identifier used by the HTTP surface and the probe argv. */
  readonly id: string
  /** Short human-readable title for the dashboard card. */
  readonly title: string
  /** What the scenario demonstrates and, where relevant, the corrected form. */
  readonly description: string
  /** The `defineEnv` schema local to this scenario. */
  readonly schema: EnvSchema
  /** The string-shaped source handed to the probe as its entire environment. */
  readonly source: Readonly<Record<string, string>>
  /** Whether the probe registers the module in strict unknown-key mode. */
  readonly strict: boolean
  /** The outcome the runner and the e2e tier assert against. */
  readonly expected: ProbeExpectation
}

/**
 * The shared schema most scenarios validate against.
 *
 * Three namespaces are enough to exercise every issue code: a defaulted
 * `server`, a `database` whose `url` keeps a legacy variable name through
 * `.meta({ env })` and whose `poolMax` is coerced from a string, and an `auth`
 * secret with a minimum length. Coercion is explicit because the source is
 * always string-shaped.
 */
const probeSchema = defineEnv({
  server: z.object({
    port: z.coerce.number().int().min(1).max(65535).default(3001),
    env: z.enum(['development', 'test', 'production']).default('development'),
  }),
  database: z.object({
    url: z.url().meta({ env: 'DB_CONNECTION_STRING' }),
    poolMax: z.coerce.number().int().positive().default(10),
  }),
  auth: z.object({
    jwtSecret: z.string().min(32),
  }),
})

/** A valid connection string that is validated as a URL but never dialed. */
const VALID_DB_URL = 'postgres://localhost:5432/example'

/** A fake secret that satisfies the minimum-length constraint. */
const VALID_JWT_SECRET = 'probe-only-fake-jwt-secret-000000000000'

/**
 * A recognizable, obviously fake secret planted to prove absence from output.
 *
 * It is deliberately shorter than the 32-character minimum so it fails its
 * constraint, which makes the library name the variable in the report while its
 * value must appear nowhere in the captured stdout or stderr.
 */
export const PLANTED_SECRET_MARKER = 'PLANTED_FAKE_SECRET_MARKER'

/** A complete, valid source; numeric and enum leaves fall back to their defaults. */
const VALID_SOURCE: Readonly<Record<string, string>> = {
  DB_CONNECTION_STRING: VALID_DB_URL,
  AUTH_JWT_SECRET: VALID_JWT_SECRET,
}

/**
 * The eight curated scenarios, in dashboard order.
 *
 * Each entry is self-describing: its `expected` block is the contract the
 * runner and e2e assert, and its `description` explains what a reader should
 * look for in the captured report.
 */
export const SCENARIOS: readonly ProbeScenario[] = [
  {
    id: 'valid',
    title: 'Valid environment',
    description:
      'A complete, valid source. Every numeric and enum leaf falls back to its default, so the probe validates cleanly and exits zero without binding a port.',
    schema: probeSchema,
    source: VALID_SOURCE,
    strict: false,
    expected: { exitClass: 'success', issueCodes: [] },
  },
  {
    id: 'missing-required',
    title: 'Missing required variable',
    description:
      'The required auth secret is absent, so the library reports one missing-variable issue and the process refuses to boot.',
    schema: probeSchema,
    source: { DB_CONNECTION_STRING: VALID_DB_URL },
    strict: false,
    expected: {
      exitClass: 'validation',
      issueCodes: ['BYMAX_CONFIG_MISSING'],
      issueCount: 1,
    },
  },
  {
    id: 'invalid-values',
    title: 'Three invalid values at once',
    description:
      'A malformed URL, a non-positive pool size, and a too-short secret all fail together, proving the library aggregates every violation into a single report instead of failing one variable at a time.',
    schema: probeSchema,
    source: {
      DB_CONNECTION_STRING: 'not-a-valid-url',
      DATABASE_POOL_MAX: '-5',
      AUTH_JWT_SECRET: 'short',
    },
    strict: false,
    expected: {
      exitClass: 'validation',
      issueCodes: ['BYMAX_CONFIG_INVALID'],
      issueCount: 3,
    },
  },
  {
    id: 'strict-unknown',
    title: 'Strict mode rejects an unknown key',
    description:
      'A complete, valid source plus one undeclared SERVER_DEBUG variable. In strict mode a variable matching a namespace prefix but no declared leaf becomes an unknown-key issue.',
    schema: probeSchema,
    source: { ...VALID_SOURCE, SERVER_DEBUG: '1' },
    strict: true,
    expected: {
      exitClass: 'validation',
      issueCodes: ['BYMAX_CONFIG_UNKNOWN_KEY'],
      issueCount: 1,
    },
  },
  {
    id: 'legacy-mapping',
    title: 'Report names the legacy variable',
    description:
      'The database URL is invalid and is read through its legacy DB_CONNECTION_STRING name, so the report names DB_CONNECTION_STRING rather than the derived DATABASE_URL.',
    schema: probeSchema,
    source: { DB_CONNECTION_STRING: 'not-a-valid-url', AUTH_JWT_SECRET: VALID_JWT_SECRET },
    strict: false,
    expected: {
      exitClass: 'validation',
      issueCodes: ['BYMAX_CONFIG_INVALID'],
      issueCount: 1,
    },
  },
  {
    id: 'secret-never-echoed',
    title: 'Planted secret never echoed',
    description:
      'A recognizable fake secret is planted in AUTH_JWT_SECRET and fails the length constraint. The report names the variable and its constraint, and the planted value must appear nowhere in the captured output.',
    schema: probeSchema,
    source: { DB_CONNECTION_STRING: VALID_DB_URL, AUTH_JWT_SECRET: PLANTED_SECRET_MARKER },
    strict: false,
    expected: {
      exitClass: 'validation',
      issueCodes: ['BYMAX_CONFIG_INVALID'],
      issueCount: 1,
      plantedSecret: PLANTED_SECRET_MARKER,
    },
  },
  {
    id: 'hook-observability',
    title: 'Observability hook fires before the failure',
    description:
      'A missing secret and an invalid URL fail together. The onValidationError hook emits one value-free JSON line before the library throws, and the process still exits non-zero, proving the hook observes without suppressing.',
    schema: probeSchema,
    source: { DB_CONNECTION_STRING: 'not-a-valid-url' },
    strict: false,
    expected: {
      exitClass: 'validation',
      issueCodes: ['BYMAX_CONFIG_INVALID', 'BYMAX_CONFIG_MISSING'],
      issueCount: 2,
    },
  },
  {
    id: 'structured-source',
    title: 'String-shaped source constraint',
    description:
      'DATABASE_POOL_MAX is fed a JSON object literal ({"max":10}) the wrong way. Sources are string-shaped, so the object cannot be coerced to a number and fails; the corrected form is the scalar string 10.',
    schema: probeSchema,
    source: {
      DB_CONNECTION_STRING: VALID_DB_URL,
      AUTH_JWT_SECRET: VALID_JWT_SECRET,
      DATABASE_POOL_MAX: '{"max":10}',
    },
    strict: false,
    expected: {
      exitClass: 'validation',
      issueCodes: ['BYMAX_CONFIG_INVALID'],
      issueCount: 1,
    },
  },
]

/** The set of valid scenario ids, derived once from the registry. */
export const SCENARIO_IDS: readonly string[] = SCENARIOS.map((scenario) => scenario.id)

/** The registry indexed by id for constant-time lookup. */
const SCENARIOS_BY_ID: ReadonlyMap<string, ProbeScenario> = new Map(
  SCENARIOS.map((scenario) => [scenario.id, scenario]),
)

/**
 * Resolve a scenario by its id.
 *
 * @param id - A candidate scenario id from the HTTP surface or the probe argv.
 * @returns The matching scenario, or `undefined` when the id is not registered.
 */
export function getScenario(id: string): ProbeScenario | undefined {
  return SCENARIOS_BY_ID.get(id)
}
