# Phase 4: access-composition

> **Status**: ✅ Done · **Progress**: 5 / 5 tasks · **Last updated**: 2026-07-17
> **Source roadmap**: [`../DEVELOPMENT_PLAN.md`](../DEVELOPMENT_PLAN.md) §5 (Phase 04)
> **Source spec**: [`../TECHNICAL_SPECIFICATION.md`](../TECHNICAL_SPECIFICATION.md) §10.2, §12.2, §12.3

## Context

With the app validated and the failure plane covered (Phases 02..03), this phase demonstrates the
**living** configuration: typed dot-path access with compile-time inference, `has`/`getAll`,
deep-freeze immutability, the `BYMAX_CONFIG` token wired the way sibling `@bymax-one/*` libraries
consume options, `forRoot` with `isGlobal: false` scoping, and the strict-mode metadata surface.
Code-parallel with Phase 03 by design (disjoint modules); executed in numeric order.

## Rules-of-phase

1. The compile-time inference contract is CI-enforced with `@ts-expect-error` probes, not prose.
2. The mutation probe demonstrates the deep-freeze `TypeError` without ever leaving the config
   actually mutated (it must catch and report).
3. The scoping demo requires a **negative** proof: injection outside the scoped module fails, and
   an e2e asserts that failure.
4. `downstream/` mimics the sibling-library factory pattern faithfully (explicit `@Inject`,
   options object built from `ConfigService`), because it is the pattern consumers copy.

## Reference docs

- Spec §10.2 (access/downstream/scoped/strict rows), §12.2, §12.3.
- Plan §5 Phase 04; matrix rows 7, 12, 13, 15, 16, 18, 26 (metadata), 27, 35.

## Task index

| ID  | Task                                                        | Status | Priority | Size | Depends on |
| --- | ------------------------------------------------------------ | ------ | -------- | ---- | ---------- |
| 4.1 | Branch + typed access endpoints + inference probes            | ✅     | P0       | M    | Phase 02   |
| 4.2 | Immutability probe endpoint                                   | ✅     | P0       | S    | 4.1        |
| 4.3 | Downstream factory wiring (`BYMAX_CONFIG` pattern)            | ✅     | P0       | M    | 4.1        |
| 4.4 | Scoped module (`forRoot`, `isGlobal: false`) + strict metadata | ✅    | P0       | M    | 4.1        |
| 4.5 | Phase close: audit, dashboards, PR with Copilot review        | ✅     | P0       | S    | 4.1..4.4   |

## Tasks

### Task 4.1: Branch + typed access endpoints + inference probes

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: Phase 02

#### Description

`access/` endpoints for `get`, `has`, `getAll`, plus the compile-time probe file pinning the
dot-path inference contract (valid paths infer, invalid paths are compile errors).

> **Reconciliation:** the probe file is named `inference.probe.ts`, not `inference-probe.ts` as
> originally drafted here, so its path matches the repository's CI-enforced `@ts-expect-error`
> suppression gate, which greps for a literal `.probe.` filename segment. Functionally identical to
> the original description; only the filename changed.

#### Acceptance criteria

- [x] Branch `feat/phase-04-access-composition` created with `git switch -c`.
- [x] `GET /access/get?path=` (whitelisted against the mapping table, returns value + runtime
      type; secret paths masked per app policy), `GET /access/has?path=` (exercised with
      `mail.replyTo` present and absent), `GET /access/all` (masked tree, distinct from
      `/config/tree` by including runtime type annotations).
- [x] `src/access/inference.probe.ts`: valid-path `get` calls typed without casts AND
      `@ts-expect-error`-annotated invalid path + wrong-type assignments; compiled by CI
      typecheck.
- [x] Unit specs (service against `createTestConfig`) with scenario comments.

#### Files to create / modify

- `apps/api/src/access/*` (module, controller, service, inference.probe.ts) · matching `*.spec.ts`

#### Agent prompt

````
You are a senior TypeScript engineer demonstrating compile-time typed configuration access.

PROJECT: nest-config-example. Library: @bymax-one/nest-config; ConfigService<T>.get has two-level
dot-path inference; getAll returns the frozen root; has(path) reports resolved presence.

CURRENT PHASE: 4 (access-composition) - Task 4.1 of 5 (FIRST)

PRECONDITIONS
- Phase 02 merged (AppConfig schema + mask.ts exist). Phase 03 may or may not be merged; this
  phase touches disjoint files.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §12.3 + §10.2 access row
- node_modules/@bymax-one/nest-config README (ConfigService surface)

TASK
Access module + endpoints + the CI-enforced inference probe, with unit tests.

DELIVERABLES

1. Branch: `git switch -c feat/phase-04-access-composition`.
2. `src/access/access.service.ts` + controller + module: getValue(path) resolving through
   ConfigService.get against a runtime whitelist derived from the mapping service (reject unknown
   paths 404), returning { path, value (masked if secret), runtimeType }; has(path); all()
   returning the masked tree with per-leaf runtime types.
3. `src/access/inference-probe.ts`: a compile-only module with JSDoc explaining it pins matrix
   row 13; typed const assignments from get('database.url') (string), get('server.port') (number),
   get('features.bootLab') (boolean); plus @ts-expect-error blocks for get('nope.nope') and for
   assigning get('server.port') to a string. Exported as a frozen PROBE constant so nothing is
   unused.
4. Unit specs using createTestConfig overrides; scenario comments on every it().

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- No `as` casts anywhere in the demonstration paths (that would defeat the point).
- TS strict; JSDoc; timeless comments; no em dashes.

Verification:
- `pnpm --filter @nest-config-example/api exec tsc --noEmit` - exit 0 (probe compiles, expect-error
  lines hold)
- `pnpm --filter @nest-config-example/api test` - green

Completion Protocol:
1. Status ✅ here (block + index); tick checkboxes; bump Progress.
2. Plan §1 P4 row 🔄 + tasks/README mirror.
3. Completion log: `- 4.1 ✅ <date> <summary>`.
4. Commit: `feat(api): typed access endpoints and inference probes (4.1)`.
````

---

### Task 4.2: Immutability probe endpoint

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: S
- **Depends on**: 4.1

#### Description

`POST /access/mutate`: attempts a mutation on the frozen config inside a try/catch and returns the
caught `TypeError` message plus proof the value is unchanged (matrix row 18).

#### Acceptance criteria

- [x] The endpoint attempts assignment on a nested leaf, catches the `TypeError` (strict-mode
      frozen-object semantics), and returns `{ threw: true, errorName, message, valueUnchanged: true }`.
- [x] A follow-up read confirms the original value; unit spec covers both the throw and the
      unchanged read.

#### Files to create / modify

- `apps/api/src/access/access.controller.ts` · `apps/api/src/access/access.service.ts` ·
  matching `*.spec.ts`

#### Agent prompt

````
You are a senior TypeScript engineer proving deep-freeze semantics observably.

PROJECT: nest-config-example.

CURRENT PHASE: 4 (access-composition) - Task 4.2 of 5 (MIDDLE)

PRECONDITIONS
- Task 4.1 done (access module exists).

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §12.3 (the mutation probe paragraph)
- docs/tasks/phase-04-access-composition.md, this task's block

TASK
Add the mutation probe endpoint + specs.

DELIVERABLES

1. Service method attemptMutation(): reads getAll(), attempts to assign a new value to a nested
   non-secret leaf inside a function running in strict mode (ESM is always strict), catches the
   TypeError, re-reads the leaf, returns { threw, errorName, message, valueUnchanged }. JSDoc
   explains WHY the throw proves Object.freeze depth (assignment to a frozen nested object throws
   in strict mode).
2. POST /access/mutate route (no body) returning that result.
3. Unit spec: threw=true, errorName TypeError, valueUnchanged=true; plus a spec asserting the
   method never leaves a mutated tree behind even if freeze were absent (defensive assertion
   against regression in the library: compare before/after snapshots).

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Never mutate successfully; never disable strictness to force a silent failure; no em dashes.

Verification:
- `pnpm --filter @nest-config-example/api test` - green
- boot + `curl -X POST :3001/access/mutate` - threw=true, valueUnchanged=true

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 4.2 ✅ <date> <summary>`.
4. Commit: `feat(api): immutability mutation probe (4.2)`.
````

---

### Task 4.3: Downstream factory wiring (`BYMAX_CONFIG` pattern)

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: 4.1

#### Description

The `downstream/` module: a faithful replica of how a sibling `@bymax-one/*` library consumes
validated config through a `forRootAsync`-style factory, plus a direct `BYMAX_CONFIG` token
injection example, exposed via `GET /downstream/options` (matrix rows 16, 35).

> **Reconciliation:** `FakeLibModule.forRootAsync` is registered inside `downstream.module.ts`
> (its sole consumer) rather than in `app.module.ts` as originally drafted. `ConfigService` and
> `BYMAX_CONFIG` are already available anywhere because the root config module registers them
> globally, so nothing about the demonstrated wiring changes; only the import site moves, keeping
> `FakeLibModule` properly encapsulated instead of requiring a `global: true` escape hatch.

#### Acceptance criteria

- [x] `downstream/fake-lib.module.ts`: a miniature dynamic module (`forRootAsync` with
      `useFactory` + `inject: [ConfigService]`) receiving `{ url, namespace, ttlSeconds }` built
      from config; options registered under a Symbol token with explicit `@Inject`.
- [x] A second provider demonstrates injecting `BYMAX_CONFIG` directly (factory-style) with JSDoc
      contrasting the two approaches.
- [x] `GET /downstream/options` returns the options object the fake lib received (secrets masked).
- [x] Unit specs proving the factory receives validated (not raw) values.

#### Files to create / modify

- `apps/api/src/downstream/*` · matching `*.spec.ts`

#### Agent prompt

````
You are a senior NestJS engineer documenting the ecosystem's config-consumption pattern.

PROJECT: nest-config-example. The @bymax-one family contract: sibling libraries never read
process.env; the host validates once with nest-config and injects plain option objects into each
library's forRootAsync factory.

CURRENT PHASE: 4 (access-composition) - Task 4.3 of 5 (MIDDLE)

PRECONDITIONS
- Task 4.1 done.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §12.2 + §4.1 tokens table
- node_modules/@bymax-one/nest-config README (BYMAX_CONFIG token usage)

TASK
Build the downstream demonstration module + endpoint + specs.

DELIVERABLES

1. `src/downstream/fake-lib.module.ts`: FakeLibModule.forRootAsync({ useFactory, inject }) storing
   its options under FAKE_LIB_OPTIONS (Symbol); a FakeLibService with explicit
   @Inject(FAKE_LIB_OPTIONS) exposing getOptions(). JSDoc: "this mirrors the wiring of
   @bymax-one/nest-logger / nest-cache consumers".
2. In app.module.ts, register FakeLibModule.forRootAsync with a factory injecting ConfigService
   and building { url: redis.url, namespace: 'nest-config-example', ttlSeconds:
   auth.accessTtlSeconds }.
3. A second, contrasting provider (in downstream) built with { provide, useFactory,
   inject: [BYMAX_CONFIG] } consuming the frozen object directly; JSDoc contrasts service-based vs
   token-based composition and when each fits.
4. GET /downstream/options returning both results (secret-free by construction).
5. Unit specs: the factory receives coerced, validated values (numbers are numbers); the token
   injection yields the same frozen root (reference equality with getAll()).

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Explicit @Inject everywhere; Symbol tokens; TS strict; no em dashes.

Verification:
- `pnpm --filter @nest-config-example/api test` - green
- boot + `curl :3001/downstream/options` - coherent options, ttlSeconds numeric

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 4.3 ✅ <date> <summary>`.
4. Commit: `feat(api): downstream factory wiring demonstration (4.3)`.
````

---

### Task 4.4: Scoped module (`forRoot`, `isGlobal: false`) + strict metadata

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: 4.1

#### Description

The synchronous, non-global registration demo (`scoped/`) with its negative injection proof, and
the `strict-demo/` metadata endpoint feeding the Strict page (matrix rows 7, 12, 26, 27).

#### Acceptance criteria

- [x] `scoped/scoped.module.ts` registers `BymaxConfigModule.forRoot({ schema: scopedSchema })`
      with `isGlobal: false` for a two-leaf schema (its own tiny namespace, sourced from the same
      env); `GET /scoped/info` returns its values.
- [x] An e2e proves a module **outside** `scoped/` cannot inject the scoped service/token
      (compilation of a probe module rejects), documenting global-vs-scoped honestly.
- [x] `strict-demo/` endpoint returns the scenario metadata (pointing at the Boot Lab
      `strict-unknown` scenario + the non-strict contrast) for the UI.
- [x] Unit + e2e specs green.

#### Files to create / modify

- `apps/api/src/scoped/*` · `apps/api/src/strict-demo/*` · `apps/api/test/scoped-isolation.e2e-spec.ts`
  · matching `*.spec.ts`

#### Agent prompt

````
You are a senior NestJS engineer demonstrating module scoping honestly.

PROJECT: nest-config-example.

CURRENT PHASE: 4 (access-composition) - Task 4.4 of 5 (MIDDLE)

PRECONDITIONS
- Task 4.1 done. The Boot Lab strict-unknown scenario exists if Phase 03 already merged; the
  strict-demo endpoint only references scenario ids, so it does not depend on Phase 03 code.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §10.2 scoped + strict rows, §12.4 (strict contrast)
- node_modules/@bymax-one/nest-config README (forRoot, isGlobal extra)

TASK
Scoped registration + negative proof + strict metadata endpoint.

DELIVERABLES

1. `src/scoped/scoped-env.schema.ts`: a tiny defineEnv schema (namespace `scopedDemo`, two
   leaves with defaults so no new required env appears). `scoped.module.ts`: imports
   BymaxConfigModule.forRoot({ schema, isGlobal: false }) and provides ScopedInfoService reading
   its ConfigService; controller GET /scoped/info.
2. `test/scoped-isolation.e2e-spec.ts`: compiling a probe module that injects the scoped
   ConfigService WITHOUT importing scoped's config module must fail; assert the Nest resolution
   error. Also assert /scoped/info works inside the app. (This is the honest global-vs-scoped
   proof; comment it as matrix row 12.)
3. `src/strict-demo/strict-demo.controller.ts`: GET /strict/scenarios returning
   { strictScenarioId: 'strict-unknown', contrastScenarioId: 'valid', explanation } for the UI.
4. Unit specs for both services; scenario comments.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- The scoped schema must not add required variables to .env.example (defaults only).
- TS strict; JSDoc; no em dashes.

Verification:
- `pnpm --filter @nest-config-example/api test && pnpm --filter @nest-config-example/api test:e2e`
  - green
- boot + `curl :3001/scoped/info` - scoped values with defaults

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 4.4 ✅ <date> <summary>`.
4. Commit: `feat(api): scoped registration demo and strict metadata (4.4)`.
````

---

### Task 4.5: Phase close: audit, dashboards, PR with Copilot review

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: S
- **Depends on**: 4.1, 4.2, 4.3, 4.4

#### Description

Standard phase close.

#### Acceptance criteria

- [x] All tasks ✅; plan Definition of done re-verified; matrix rows 7, 12, 13, 15, 16, 18, 26,
      27, 35 confirmed accurate in the spec (already ✅ "planned-covered"; the demonstrations now
      genuinely cover them, so no symbol change is needed).
- [x] Dashboards synced; PR opened; Copilot review requested. (CI green, merge, and branch
      deletion are owned by the orchestrator, not this task.)

#### Files to create / modify

- `docs/tasks/phase-04-access-composition.md` · `docs/DEVELOPMENT_PLAN.md` · `docs/tasks/README.md`
  · `docs/TECHNICAL_SPECIFICATION.md` (matrix)

#### Agent prompt

````
You are the phase-close auditor.

PROJECT: nest-config-example.

CURRENT PHASE: 4 (access-composition) - Task 4.5 of 5 (LAST, phase close)

PRECONDITIONS
- Tasks 4.1-4.4 ✅ on feat/phase-04-access-composition.

REQUIRED READING (only these):
- This phase file; docs/DEVELOPMENT_PLAN.md §5 Phase 04 + §6

TASK
Audit, flip matrix rows, sync dashboards, PR with Copilot review, merge on green.

DELIVERABLES

1. Re-run unit + e2e + typecheck gates (the inference probe is part of typecheck).
2. Spec §7 rows flipped; dashboards (header ✅ 5/5, plan §1 P4 ✅ + Active phase P5, README
   mirror). Commit `docs(plan): mark phase 04 complete (4.5)`.
3. `gh pr create`; request the GitHub Copilot review; address all findings; merge on green with
   --squash --delete-branch; verify branch deletion.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Never merge with failing/pending checks.

Verification:
- `gh pr view <PR#> --json state` - MERGED
- `git switch main && git pull && pnpm -r test` - green

Completion Protocol:
1. Status ✅ here; Progress 5/5; Completion log for 4.5.
2. Plan §1: P4 ✅, Active phase P5.
````

## Completion log

<!-- Append-only: - N.M ✅ YYYY-MM-DD <one-line summary> -->
- 4.1 ✅ 2026-07-17 access/ get/has/all endpoints over a mapping-derived whitelist, plus the compile-time inference.probe.ts pinning `ConfigService.get`'s dot-path contract.
- 4.2 ✅ 2026-07-17 POST /access/mutate proves the deep-freeze TypeError and the unchanged snapshot; verified live with a boot + curl smoke.
- 4.3 ✅ 2026-07-17 downstream/ FakeLibModule.forRootAsync factory wiring plus the BYMAX_CONFIG token provider; GET /downstream/options verified live with a boot + curl smoke.
- 4.4 ✅ 2026-07-17 scoped/ forRoot isGlobal:false demo with the negative e2e isolation proof, and strict-demo/ metadata endpoint; createTestApp() extended with the new feature modules.
- 4.5 ✅ 2026-07-17 Phase close: gates green (lint, typecheck, format:check, 98 unit + 16 e2e, invariants), code-review and security-review to zero findings, dashboards synced, PR opened with Copilot review requested.
