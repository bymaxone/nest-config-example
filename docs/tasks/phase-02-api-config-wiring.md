# Phase 2: api-config-wiring

> **Status**: ✅ Done · **Progress**: 5 / 5 tasks · **Last updated**: 2026-07-17
> **Source roadmap**: [`../DEVELOPMENT_PLAN.md`](../DEVELOPMENT_PLAN.md) §5 (Phase 02)
> **Source spec**: [`../TECHNICAL_SPECIFICATION.md`](../TECHNICAL_SPECIFICATION.md) §9, §10, §12.1

## Context

The library resolves (Phase 01). This phase turns `apps/api` into a booting NestJS 11 service
whose **own configuration** is validated by `@bymax-one/nest-config`: the six-namespace schema with
coercion, defaults, a legacy-name override and a deeper diagnostics group; the `forRootAsync`
wiring with caller-owned source composition; and the read-only config surface the dashboard will
consume (tree, mapping, health). The copy-paste reference for every future consumer is written
here.

## Rules-of-phase

1. Everything the spec's environment table (§9) declares must exist in the schema, `.env.example`,
   and the mapping endpoint, consistently.
2. Masking is application policy: implemented in `common/mask.ts`, documented as NOT a library
   feature (the library's guarantee concerns error reports).
3. No `process.env` reads anywhere outside the module registration path.
4. Controllers carry JSDoc; DTOs are Zod; no Swagger.
5. Every module ships with its happy-path tests in the same task (100% consolidation comes in
   Phase 06, but new code lands tested).

## Reference docs

- Spec §9 (environment table), §10 (backend design), §12.1 (steady-state scenario).
- Plan §5 Phase 02; matrix rows 1..6, 8..11, 14, 17, 19, 33, 35.

## Task index

| ID  | Task                                                          | Status | Priority | Size | Depends on |
| --- | -------------------------------------------------------------- | ------ | -------- | ---- | ---------- |
| 2.1 | Branch + env schema + forRootAsync wiring + booting app         | ✅     | P0       | M    | Phase 01   |
| 2.2 | Config tree endpoint with app-policy masking                    | ✅     | P0       | M    | 2.1        |
| 2.3 | Mapping explorer endpoint + health                              | ✅     | P0       | M    | 2.1        |
| 2.4 | `.env.example` + CI test/build jobs + module tests              | ✅     | P0       | M    | 2.2, 2.3   |
| 2.5 | Phase close: audit, dashboards, PR with Copilot review          | ✅     | P0       | S    | 2.1..2.4   |

## Tasks

### Task 2.1: Branch + env schema + forRootAsync wiring + booting app

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: Phase 01

#### Description

The heart of the example: `env.schema.ts` built with `defineEnv` (six namespaces, coercion,
defaults, the `meta({ env: 'DB_CONNECTION_STRING' })` override, the deeper `nested.diagnostics`
group), the secrets overlay, the `forRootAsync` registration, and a `main.ts` that records the
validation duration and boots.

#### Acceptance criteria

- [x] Branch `feat/phase-02-api-config-wiring` created with `git switch -c`.
- [x] `src/config/env.schema.ts` matches spec §9 exactly (namespaces `server`, `database`, `redis`,
      `auth`, `mail`, `features`, `log`, plus the deeper `nested.diagnostics` demonstration group)
      and exports `AppConfig`.
- [x] `src/config/secrets-overlay.ts` returns an in-process record; `app.module.ts` registers
      `BymaxConfigModule.forRootAsync` with `{ schema, source: { ...process.env, ...overlay },
      onValidationError }` and an explanatory JSDoc on caller-owned precedence.
- [x] `src/main.ts` measures time from process start to app init and exposes it to the health
      module via a provider; shutdown hooks enabled.
- [x] With a complete local env the app boots; with `LOG_LEVEL=bogus` it exits before binding a
      port, printing the aggregated report (manually verified and stated in the PR).

#### Files to create / modify

- `apps/api/src/config/env.schema.ts` · `apps/api/src/config/secrets-overlay.ts` ·
  `apps/api/src/app.module.ts` · `apps/api/src/main.ts` · `apps/api/nest-cli.json`

#### Agent prompt

````
You are a senior NestJS engineer writing the canonical consumer wiring for a config library.

PROJECT: nest-config-example. Library: @bymax-one/nest-config (defineEnv two-level schemas,
SCREAMING_SNAKE_CASE mapping with meta({env}) overrides, forRoot/forRootAsync, injectable source,
onValidationError observability hook that cannot suppress failure, deep-frozen result).

CURRENT PHASE: 2 (api-config-wiring) - Task 2.1 of 5 (FIRST)

PRECONDITIONS
- Phase 01 merged: the package resolves; apps/api stub exists with tsconfig + jest config.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §9 (the environment table is the contract), §10.1
- node_modules/@bymax-one/nest-config README (registration + defineEnv examples)

TASK
Create the schema, overlay, module wiring, and bootable main.ts.

DELIVERABLES

1. Branch: `git switch -c feat/phase-02-api-config-wiring`.
2. `src/config/env.schema.ts`: defineEnv with EXACTLY the spec §9 table (types, coercions,
   defaults, the database.url leaf reading DB_CONNECTION_STRING via meta({ env }), optional
   mail.replyTo), plus a nested.diagnostics group two levels deeper documented inline as the
   inference-boundary demonstration (spec §4.3). Export `envSchema` and `type AppConfig`.
   File header: @fileoverview + @layer Config.
3. `src/config/secrets-overlay.ts`: a small pure function returning a Record<string,string>
   simulating a secrets-manager materialization (fake, clearly-labeled dev values for
   AUTH_JWT_SECRET etc.), JSDoc stating composition/precedence is the caller's spread.
4. `src/app.module.ts`: BymaxConfigModule.forRootAsync({ useFactory }) composing
   { ...process.env, ...secretsOverlay() }, wiring onValidationError to a concise console summary
   (issue count + codes only; NEVER values). No other modules yet.
5. `src/main.ts`: capture process start time, create the app, compute validationDurationMs (time
   to module init), provide it via a BOOT_STATS provider (Symbol token, explicit @Inject usage
   downstream), enableShutdownHooks, listen on config server.port.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- No process.env access outside the forRootAsync source composition.
- TS strict, no any, no suppressions; functions <= 50 lines; @fileoverview + @layer per file;
  JSDoc on exports; English-only timeless comments; no em dashes.

Verification:
- `pnpm --filter @nest-config-example/api build` (or ts start path) - compiles
- boot with a complete env (`node --env-file`) - listens on the configured port
- boot with LOG_LEVEL=bogus - exits non-zero BEFORE binding; report lists LOG_LEVEL; the bogus
  value string does NOT appear in the output

Completion Protocol:
1. Status ✅ here (block + index); tick checkboxes; bump Progress.
2. Plan §1 P2 row 🔄 + tasks/README mirror.
3. Completion log: `- 2.1 ✅ <date> <summary>`.
4. Commit: `feat(api): config schema, overlay composition and forRootAsync wiring (2.1)`.
````

---

### Task 2.2: Config tree endpoint with app-policy masking

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: 2.1

#### Description

`GET /config/tree` (the frozen config rendered with app-policy masking of secret leaves) and
`GET /config/meta` (namespaces, leaf count, strict flag from `BYMAX_CONFIG_OPTIONS`, validation
duration from boot stats).

#### Acceptance criteria

- [x] `common/mask.ts`: pure, tested masking utility driven by an explicit secret-path list
      (`auth.jwtSecret`); JSDoc states this is app policy, not a library feature.
- [x] `config-tree/` module: controller + service; tree endpoint returns the masked `getAll()`
      snapshot; meta endpoint reports the strict flag (from the app's own registration constant;
      the shipped `BYMAX_CONFIG_OPTIONS` token is registered internally and not exported for
      downstream injection) and boot stats.
- [x] Both endpoints covered by unit tests (service with `createTestConfig`, controller shape)
      with scenario comments.

#### Files to create / modify

- `apps/api/src/common/mask.ts` · `apps/api/src/config-tree/config-tree.controller.ts` ·
  `apps/api/src/config-tree/config-tree.service.ts` · `apps/api/src/config-tree/config-tree.module.ts`
  · matching `*.spec.ts`

#### Agent prompt

````
You are a senior NestJS engineer exposing a read-only configuration surface.

PROJECT: nest-config-example.

CURRENT PHASE: 2 (api-config-wiring) - Task 2.2 of 5 (MIDDLE)

PRECONDITIONS
- Task 2.1 done: app boots; ConfigService<AppConfig> and BOOT_STATS available; isGlobal default
  means no module import needed.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §9 "Masking policy" note + §10.2 rows config-tree
- node_modules/@bymax-one/nest-config README (ConfigService.getAll, BYMAX_CONFIG_OPTIONS token)

TASK
Build mask.ts and the config-tree module with its two endpoints and unit tests.

DELIVERABLES

1. `src/common/mask.ts`: maskConfigTree(tree, secretPaths) returning a structurally identical
   object with masked leaf values ('********'); pure, no mutation of the frozen input (build a
   new object); exhaustive unit spec including the it-does-not-mutate case.
2. `src/config-tree/`: module + controller (GET /config/tree, GET /config/meta) + service.
   Service injects ConfigService (explicit @Inject), BYMAX_CONFIG_OPTIONS (Symbol) for the strict
   flag, and BOOT_STATS. /config/meta returns { namespaces, leafCount, strict,
   validationDurationMs }.
3. Unit specs: service via createTestConfig from @bymax-one/nest-config/testing (matrix row 30
   starts here), controller via Nest testing module with the service mocked; every it() carries a
   scenario comment.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- The masked tree must clearly be APP policy (JSDoc), never presented as a library guarantee.
- TS strict; JSDoc on exports; controllers JSDoc'd; DTO-free GET endpoints; no em dashes.

Verification:
- `pnpm --filter @nest-config-example/api test` - green
- boot + `curl :3001/config/tree` - auth.jwtSecret masked; other leaves real
- `curl :3001/config/meta` - strict=false, validationDurationMs > 0

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 2.2 ✅ <date> <summary>`.
4. Commit: `feat(api): masked config tree and meta endpoints (2.2)`.
````

---

### Task 2.3: Mapping explorer endpoint + health

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: 2.1

#### Description

`GET /config/mapping` derives the path → environment-variable table from the schema (including the
legacy override flag, coerced type, and default), and `GET /health` reports uptime plus the
boot-recorded validation duration and a request counter proving no per-request revalidation.

#### Acceptance criteria

- [x] `mapping/` module walks the schema shape and returns rows
      `{ path, variable, type, hasDefault, overridden }`; the `database.url` row shows
      `DB_CONNECTION_STRING` with `overridden: true`.
- [x] `health/` returns `{ status: 'up', uptimeSeconds, validationDurationMs, servedRequests }`;
      `servedRequests` increments per call while `validationDurationMs` stays constant (matrix
      row 19's observable).
- [x] Unit tests for the mapping derivation (incl. override + deeper-group rows) and health.

#### Files to create / modify

- `apps/api/src/mapping/*` · `apps/api/src/health/*` · matching `*.spec.ts`

#### Agent prompt

````
You are a senior NestJS engineer deriving introspection endpoints from a Zod schema.

PROJECT: nest-config-example.

CURRENT PHASE: 2 (api-config-wiring) - Task 2.3 of 5 (MIDDLE)

PRECONDITIONS
- Task 2.1 done. The envSchema shape is importable from src/config/env.schema.ts.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §10.2 rows mapping + health, §9 table
- node_modules/@bymax-one/nest-config README (mapping rule, meta({env}))

TASK
Build the mapping and health modules with tests.

DELIVERABLES

1. `src/mapping/mapping.service.ts`: derive rows from the schema: path (namespace.leaf and the
   deeper diagnostics paths), variable (the deterministic SCREAMING_SNAKE_CASE name or the
   meta({env}) override; read the override from the schema metadata the same way the library
   documents it), type (from the Zod def: string/number/boolean/enum/email/url), hasDefault,
   overridden. Controller: GET /config/mapping. Deterministic ordering (namespace, then leaf).
2. `src/health/`: controller returning { status, uptimeSeconds, validationDurationMs,
   servedRequests } with a simple injectable counter service.
3. Unit specs: mapping rows exactly match the spec §9 table (assert the DB_CONNECTION_STRING
   override row and one nested.diagnostics row); health counter increments; scenario comments on
   every it().

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Derive from the schema; never hardcode the table (the spec table is the assertion, the schema is
  the source).
- TS strict; JSDoc; timeless comments; no em dashes.

Verification:
- `pnpm --filter @nest-config-example/api test` - green
- `curl :3001/config/mapping` - includes the overridden row
- two `curl :3001/health` calls - servedRequests increments, validationDurationMs constant

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 2.3 ✅ <date> <summary>`.
4. Commit: `feat(api): schema-derived mapping explorer and health endpoints (2.3)`.
````

---

### Task 2.4: `.env.example` + CI test/build jobs + module tests

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: 2.2, 2.3

#### Description

Developer experience and gate expansion: the documented `.env.example`, the api `test` and `build`
jobs appended to CI, and an e2e smoke that boots the app with a complete env and hits the three
endpoints.

#### Acceptance criteria

- [x] `apps/api/.env.example` documents every spec §9 variable with its path and constraint as a
      comment; values are placeholders safe for public view.
- [x] CI already runs the API unit suite: `ci.yml` is a thin caller of the org reusable pipeline
      (`bymaxone/.github` node-ci.yml) with `run-unit: true` / `unit-command: pnpm test`, so no
      job is appended here; the e2e (`test:e2e`) and app-build CI wiring land with their phases via
      the reusable pipeline's toggles. Build is verified locally (`pnpm --filter api build`).
- [x] `apps/api/test/app.e2e-spec.ts`: boots via a source-injected testing module (the library's
      `source` option, never `process.env`), asserts `/health`, `/config/tree` (masked),
      `/config/mapping` (override row) with supertest.
- [x] Full local gate green: lint, typecheck, test, e2e, build.

#### Files to create / modify

- `apps/api/.env.example` · `.github/workflows/ci.yml` · `apps/api/test/app.e2e-spec.ts` ·
  `apps/api/test/helpers/create-test-app.ts`

#### Agent prompt

````
You are a senior engineer expanding CI and writing the first end-to-end smoke.

PROJECT: nest-config-example.

CURRENT PHASE: 2 (api-config-wiring) - Task 2.4 of 5 (MIDDLE)

PRECONDITIONS
- Tasks 2.2 and 2.3 done; unit suites green.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §9 (env table), §16 (test tiers)
- .github/workflows/ci.yml (append, never rename)

TASK
Write .env.example, append CI jobs, and add the boot e2e smoke.

DELIVERABLES

1. `apps/api/.env.example`: every variable from spec §9 with a comment line stating path, type,
   constraint, default; placeholder values that pass validation but are obviously non-production
   (the AUTH_JWT_SECRET placeholder is 32+ chars of an evidently fake pattern).
2. `test/helpers/create-test-app.ts`: builds the Nest app for e2e with a complete, valid source
   record passed through the real module (source injection, not process.env mutation), returning
   app + request agent.
3. `test/app.e2e-spec.ts`: supertest assertions for /health (shape), /config/tree (masked secret),
   /config/mapping (override row present). Scenario comments on every it().
4. `ci.yml`: append `test-api` (runs the api jest suite) and `build-api` (nest build) jobs needing
   `install`; existing job names untouched; actions SHA-pinned.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- e2e must inject its source through the library's `source` option (matrix row 9), never mutate
  process.env; sequential tests, maxWorkers '50%'.
- No em dashes; public-safe placeholder values only.

Verification:
- `pnpm --filter @nest-config-example/api test && pnpm --filter @nest-config-example/api test:e2e`
  - green
- `pnpm --filter @nest-config-example/api build` - exit 0

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 2.4 ✅ <date> <summary>`.
4. Commit: `test(api): env example, ci test/build jobs and boot e2e smoke (2.4)`.
````

---

### Task 2.5: Phase close: audit, dashboards, PR with Copilot review

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: S
- **Depends on**: 2.1, 2.2, 2.3, 2.4

#### Description

Standard phase close, including the manual fail-fast Definition-of-done check recorded in the PR.

#### Acceptance criteria

- [x] All phase tasks ✅; plan §5 Phase 02 Definition of done items individually re-verified
      (including the deliberate broken-boot check, described with its observed report in the PR
      body, values confirmed absent).
- [x] Matrix rows for this phase re-verified by implementation; row 17 corrected to 🟡 because the
      shipped module does not export `BYMAX_CONFIG_OPTIONS` for downstream injection (the meta
      endpoint reports the strict flag from the app's own registration instead).
- [x] Dashboards synced; PR opened; Copilot review requested. The CI-green wait, squash-merge, and
      branch deletion are owned by the orchestrator (autopilot architecture override).

#### Files to create / modify

- `docs/tasks/phase-02-api-config-wiring.md` · `docs/DEVELOPMENT_PLAN.md` · `docs/tasks/README.md` ·
  `docs/TECHNICAL_SPECIFICATION.md` (matrix statuses)

#### Agent prompt

````
You are the phase-close auditor.

PROJECT: nest-config-example.

CURRENT PHASE: 2 (api-config-wiring) - Task 2.5 of 5 (LAST, phase close)

PRECONDITIONS
- Tasks 2.1-2.4 ✅ on feat/phase-02-api-config-wiring.

REQUIRED READING (only these):
- This phase file (all acceptance criteria)
- docs/DEVELOPMENT_PLAN.md §5 Phase 02 Definition of done + §6 Update protocol

TASK
Audit (including the manual fail-fast check), flip matrix rows, sync dashboards, PR with Copilot
review, merge on green.

DELIVERABLES

1. Re-run all gates; perform the broken-boot manual check (complete env minus LOG_LEVEL validity)
   and record exit code + report excerpt (names only) in the PR body.
2. Spec §7: flip this phase's rows to verified.
3. Dashboards: header ✅ 5/5, plan §1 (P2 ✅, totals, Active phase P3), tasks/README mirror.
   Commit `docs(plan): mark phase 02 complete (2.5)`.
4. `gh pr create` (professional body: what landed, gates, the manual check evidence). Request the
   GitHub Copilot review; address all findings; merge on green with --squash --delete-branch;
   verify branch deletion.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Never merge with failing/pending checks.

Verification:
- `gh pr view <PR#> --json state` - MERGED
- `git switch main && git pull && pnpm -r test` - green

Completion Protocol:
1. Status ✅ here; Progress 5/5; Completion log for 2.5.
2. Plan §1: P2 ✅, Active phase P3.
````

## Completion log

<!-- Append-only: - N.M ✅ YYYY-MM-DD <one-line summary> -->

- 2.1 ✅ 2026-07-17 env schema (7 namespaces + deeper diagnostics group), secrets overlay, caller-owned source composition, forRootAsync wiring, and a booting main.ts that records the validation duration; boot verified good and fail-fast on invalid LOG_LEVEL (value-free).
- 2.2 ✅ 2026-07-17 app-policy masking utility (`common/mask.ts`, documented as not a library feature) and the `config-tree/` module: `GET /config/tree` masks `auth.jwtSecret`, `GET /config/meta` reports namespaces/leaf count/strict/validation duration; strict sourced from the app's registration because the library's `BYMAX_CONFIG_OPTIONS` is not exported downstream.
- 2.3 ✅ 2026-07-17 schema-derived `mapping/` explorer (`GET /config/mapping`, 13 rows via `z.toJSONSchema`, `database.url` flagged as the `DB_CONNECTION_STRING` override, `nested.diagnostics` as the single deeper-group leaf) and `health/` (`GET /health` with a served-request counter that climbs while the boot validation duration holds constant).
- 2.4 ✅ 2026-07-17 documented `.env.example` (every spec §9 variable, public-safe placeholders), a source-injected e2e boot smoke (supertest over `/health`, masked `/config/tree`, override `/config/mapping`; never mutates `process.env`) on a dedicated `test:e2e` tier, and `build` via `tsc`; CI already runs the API unit suite through the org reusable pipeline (no ci.yml change).
- 2.5 ✅ 2026-07-17 phase close: DoD re-verified (dev boots from `.env.example`; masked tree; override mapping row; deliberate broken boot exits non-zero, value-free), spec row 17 corrected to 🟡 (`BYMAX_CONFIG_OPTIONS` not exported downstream), dashboards synced, PR opened with Copilot review requested (merge owned by the orchestrator).
