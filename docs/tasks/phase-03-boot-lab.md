# Phase 3: boot-lab

> **Status**: ✅ Done · **Progress**: 5 / 5 tasks · **Last updated**: 2026-07-17
> **Source roadmap**: [`../DEVELOPMENT_PLAN.md`](../DEVELOPMENT_PLAN.md) §5 (Phase 03)
> **Source spec**: [`../TECHNICAL_SPECIFICATION.md`](../TECHNICAL_SPECIFICATION.md) §11, §12.4, §15, §18

## Context

The API runs on a valid environment (Phase 02). This phase builds the **fail-fast demonstration
engine**: real, short-lived probe processes launched against curated broken environments, their
exit codes and aggregated value-free reports captured and served to the dashboard. This is the
honest counterpart to "a misconfigured process refuses to boot": the process really is a process,
the report really is the library's, and the planted secret really is proven absent.

## Rules-of-phase

1. Scenarios are **statically defined**. The HTTP surface accepts scenario ids only; no
   user-supplied schema, env content, or code ever reaches a probe (spec §18.2).
2. Probes receive an **explicit** env record (never inherit the parent process env), run under a
   hard timeout, one at a time.
3. A probe failure that is not a validation failure (spawn error, timeout) is reported as
   `infrastructure`, never conflated with the library behavior (spec §15).
4. Every scenario declares its expected outcome (exit class + issue codes) in data, so the e2e
   tier asserts scenarios mechanically.

## Reference docs

- Spec §11 (the Boot Lab design, scenario list), §12.4, §15 (error taxonomy), §18 (safety).
- Plan §5 Phase 03; matrix rows 4, 9, 20..29, 34.

## Task index

| ID  | Task                                                         | Status | Priority | Size | Depends on |
| --- | ------------------------------------------------------------- | ------ | -------- | ---- | ---------- |
| 3.1 | Branch + probe binary + scenario registry                      | ✅     | P0       | M    | Phase 02   |
| 3.2 | Probe runner: spawn, timeout, single-flight, run store          | ✅     | P0       | M    | 3.1        |
| 3.3 | Boot Lab HTTP surface + report extraction + proofs             | ✅     | P0       | M    | 3.2        |
| 3.4 | Scenario e2e + module-compilation failure harness              | ✅     | P0       | M    | 3.3        |
| 3.5 | Phase close: audit, dashboards, PR with Copilot review         | ✅     | P0       | S    | 3.1..3.4   |

## Tasks

### Task 3.1: Branch + probe binary + scenario registry

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: Phase 02

#### Description

The probe entrypoint (a minimal Nest bootstrap around `BymaxConfigModule.forRoot` for a scenario
schema) and the typed scenario registry covering all eight spec §11.2 cases.

#### Acceptance criteria

- [x] Branch `feat/phase-03-boot-lab` created with `git switch -c`.
- [x] `probes/boot-probe.ts`: reads a scenario id from argv, resolves the scenario, registers
      `BymaxConfigModule.forRoot({ schema, source, strict, onValidationError })`, exits 0 on
      success without binding any port; on validation failure the error propagates naturally
      (non-zero exit, report on stderr). The `hook-observability` scenario wires
      `onValidationError` to emit one JSON line (`issueCount`, `codes`) before the failure.
- [x] `probes/scenarios.ts`: typed registry with, per scenario: id, title, description, schema,
      source record, strict flag, `expected` block (`exitClass: 'success' | 'validation'`,
      `issueCodes: [...]`, `plantedSecret?: string`). All eight scenarios present: `valid`,
      `missing-required`, `invalid-values` (3 violations), `strict-unknown`, `legacy-mapping`,
      `secret-never-echoed`, `hook-observability`, `structured-source`.
- [x] Probe compiles with the app build; a manual run of `valid` exits 0 and `missing-required`
      exits non-zero.

#### Files to create / modify

- `apps/api/probes/boot-probe.ts` · `apps/api/probes/scenarios.ts` · `apps/api/tsconfig.json`
  (include probes) · `apps/api/package.json` (probe build/run script)

#### Agent prompt

````
You are a senior NestJS engineer building a controlled boot-failure probe.

PROJECT: nest-config-example. Library: @bymax-one/nest-config. Its module aborts NestFactory
resolution with BymaxConfigValidationError (aggregated, value-free report; issue codes
BYMAX_CONFIG_MISSING / BYMAX_CONFIG_INVALID / BYMAX_CONFIG_UNKNOWN_KEY; onValidationError hook
runs first and cannot suppress).

CURRENT PHASE: 3 (boot-lab) - Task 3.1 of 5 (FIRST)

PRECONDITIONS
- Phase 02 merged: apps/api boots; the library wiring pattern is established.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §11 (all of it; the scenario list in §11.2 is the contract)
- node_modules/@bymax-one/nest-config README (forRoot options incl. strict + onValidationError)

TASK
Create the probe entrypoint and the typed scenario registry.

DELIVERABLES

1. Branch: `git switch -c feat/phase-03-boot-lab`.
2. `probes/scenarios.ts`: export interface ProbeScenario { id, title, description, schema (a
   defineEnv schema local to the scenario), source (Record<string,string>), strict, expected:
   { exitClass, issueCodes, plantedSecret? } } and the SCENARIOS registry with the eight spec
   cases. The secret-never-echoed scenario plants a recognizable fake value (e.g. a marker string
   that could never be a real credential) in a leaf that FAILS a different constraint, so the
   report mentions the variable but must not contain the value. structured-source demonstrates
   the string-shape rule: first a JSON-object-in-the-wrong-shape entry that fails, described, and
   the corrected serialized form in the description.
3. `probes/boot-probe.ts`: argv scenario id, registry lookup (unknown id exits 2 with a one-line
   usage message), NestFactory.create over a module registering BymaxConfigModule.forRoot with the
   scenario config, then immediate app.close() and exit 0. No HTTP listen call anywhere.
4. Build integration: probes compile with the api build; add script `probe` running the compiled
   probe (document `node dist/probes/boot-probe.js <id>` or the tsx path used by the runner).

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Scenario data is static and typed; no dynamic schema construction from external input.
- TS strict; @fileoverview + @layer per file; scenario descriptions public-grade; no em dashes.

Verification:
- probe `valid` - exit 0, no port bound
- probe `missing-required` - non-zero exit; stderr contains the aggregated report; exit happens
  without any listen
- probe `secret-never-echoed` - stderr does NOT contain the planted marker string

Completion Protocol:
1. Status ✅ here (block + index); tick checkboxes; bump Progress.
2. Plan §1 P3 row 🔄 + tasks/README mirror.
3. Completion log: `- 3.1 ✅ <date> <summary>`.
4. Commit: `feat(probes): boot probe binary and scenario registry (3.1)`.
````

---

### Task 3.2: Probe runner: spawn, timeout, single-flight, run store

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: 3.1

#### Description

The service that launches probes as child processes with an explicit env, enforces the timeout and
single-flight rule, classifies outcomes, and stores runs in a bounded ring buffer.

#### Acceptance criteria

- [x] `boot-lab/probe-runner.service.ts`: spawns `node` on the compiled probe with
      `{ env: scenario-only record, timeout }`; never passes the parent env; kills on timeout;
      returns `{ exitCode, stdout, stderr, durationMs, outcome }` where outcome is
      `success | validation-failure | infrastructure`.
- [x] Single-flight: a second run request while one is active gets `409`-shaped rejection from the
      service layer; concurrency proven by a unit test with a slow fake.
- [x] `boot-lab/run-store.service.ts`: bounded ring buffer (last 50 runs) with ids and timestamps.
- [x] Spawn seam injectable (the child_process call behind a Symbol-token provider) so units mock
      it; runner covered by unit tests including timeout and infrastructure classification.

#### Files to create / modify

- `apps/api/src/boot-lab/probe-runner.service.ts` · `apps/api/src/boot-lab/run-store.service.ts` ·
  `apps/api/src/boot-lab/boot-lab.tokens.ts` · matching `*.spec.ts`

#### Agent prompt

````
You are a senior Node engineer running controlled child processes safely.

PROJECT: nest-config-example.

CURRENT PHASE: 3 (boot-lab) - Task 3.2 of 5 (MIDDLE)

PRECONDITIONS
- Task 3.1 done: probe binary + scenarios exist and run manually.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §11.3 (runner rules), §15, §18.2
- docs/tasks/phase-03-boot-lab.md, this task's block

TASK
Build the runner and run store with full unit coverage of the control paths.

DELIVERABLES

1. `src/boot-lab/boot-lab.tokens.ts`: Symbol tokens (PROBE_SPAWNER, BOOT_LAB_OPTIONS) + the
   injectable spawner interface (a thin promisified wrapper around child_process.execFile/spawn
   capturing stdout/stderr/exit).
2. `src/boot-lab/probe-runner.service.ts`: explicit @Inject of the spawner; run(scenarioId):
   resolves the scenario, builds the EXPLICIT env (scenario.source only, plus the minimal NODE
   options needed), enforces a hard timeout (config-driven, default 10s), classifies:
   exit 0 -> success; non-zero with a parseable validation report -> validation-failure;
   anything else (timeout, spawn error) -> infrastructure. Single-flight via an internal lock;
   a concurrent call rejects with a typed BootLabBusyError.
3. `src/boot-lab/run-store.service.ts`: ring buffer of 50 { id, scenarioId, startedAt, result };
   getById, list.
4. Unit specs with the spawner mocked: success, validation, timeout kill, infrastructure error,
   busy rejection, ring-buffer eviction. Scenario comments on every it().

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- The child env is ONLY the scenario record: assert in code (and test) that parent process.env is
  not forwarded.
- Functions <= 50 lines; TS strict; no suppressions; no em dashes.

Verification:
- `pnpm --filter @nest-config-example/api test` - green, new specs included

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 3.2 ✅ <date> <summary>`.
4. Commit: `feat(api): probe runner with timeout, single-flight and run store (3.2)`.
````

---

### Task 3.3: Boot Lab HTTP surface + report extraction + proofs

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: 3.2

#### Description

The controller (`GET /boot-lab/scenarios`, `POST /boot-lab/run`, `GET /boot-lab/runs/:id`), the
report extractor that isolates the aggregated report from stderr, and the machine-checked proofs
(expected issue codes present; planted secret absent) attached to each run result.

#### Acceptance criteria

- [x] Scenario list endpoint returns public metadata + expected outcome (never source values of
      secret-bearing entries).
- [x] Run endpoint validates the id (Zod DTO), enforces the feature flag (`features.bootLab`,
      `403` when off), triggers the runner, returns the stored run with: extracted report text,
      detected issue codes, `proofs: { expectedCodesMatched, plantedSecretAbsent }`.
- [x] Unknown scenario `404`; busy runner surfaces `409`.
- [x] Unit tests for the extractor (report parsing from realistic stderr fixtures) and controller
      paths.

#### Files to create / modify

- `apps/api/src/boot-lab/boot-lab.controller.ts` · `apps/api/src/boot-lab/report-extractor.ts` ·
  `apps/api/src/boot-lab/boot-lab.module.ts` · `apps/api/src/boot-lab/dto/run-request.dto.ts` ·
  matching `*.spec.ts`

#### Agent prompt

````
You are a senior NestJS engineer exposing a controlled demonstration surface.

PROJECT: nest-config-example.

CURRENT PHASE: 3 (boot-lab) - Task 3.3 of 5 (MIDDLE)

PRECONDITIONS
- Task 3.2 done: runner + store tested with a mocked spawner.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §10.2 boot-lab row, §11.3-§11.4, §15
- docs/tasks/phase-03-boot-lab.md, this task's block

TASK
Controller + DTO + report extractor + proof computation, with unit tests.

DELIVERABLES

1. `src/boot-lab/report-extractor.ts`: pure functions extractReport(stderr) (isolates the
   aggregated report block; tolerant of surrounding log noise) and detectIssueCodes(reportOrError
   output) returning the BYMAX_CONFIG_* codes present. Fixture-driven unit spec.
2. `src/boot-lab/dto/run-request.dto.ts`: Zod schema { scenarioId: enum of registry ids }.
3. `src/boot-lab/boot-lab.controller.ts` + module wiring: the three routes; the feature-flag guard
   reading features.bootLab via ConfigService; proofs computed against scenario.expected
   (expectedCodesMatched; plantedSecretAbsent = planted marker not found in stdout+stderr; proofs
   only present when applicable). JSDoc on every route.
4. Controller/unit specs: 200 happy path per outcome class, 403 flag off, 404 unknown id, 409
   busy. Scenario comments everywhere.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Scenario ids only; never accept schema/env/code input; never echo secret-bearing source entries
  in the scenarios endpoint.
- TS strict; Zod DTO via the shared pipe; no em dashes.

Verification:
- `pnpm --filter @nest-config-example/api test` - green
- boot + `curl -X POST :3001/boot-lab/run -d '{"scenarioId":"invalid-values"}'` - outcome
  validation-failure with three issue codes and expectedCodesMatched=true

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 3.3 ✅ <date> <summary>`.
4. Commit: `feat(api): boot lab endpoints, report extraction and proofs (3.3)`.
````

---

### Task 3.4: Scenario e2e + module-compilation failure harness

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: 3.3

#### Description

Continuous proof: every scenario executed end to end through real spawns, plus the fast
`Test.createTestingModule` harness asserting the structured `BymaxConfigValidationError` (matrix
row 23), so the demonstration cannot silently rot.

#### Acceptance criteria

- [x] `test/boot-lab.e2e-spec.ts`: iterates the registry; for each scenario asserts exit class,
      expected issue codes, and (where applicable) planted-secret absence and hook-output capture;
      probes run **serially**.
- [x] `test/validation-error.e2e-spec.ts`: compiles a testing module with a broken source and
      asserts rejection with `BymaxConfigValidationError` (code, `issues[]` path/variable/code,
      value-free messages).
- [x] Suite green under the repo's sequential/bounded test rules; CI e2e job covers it.

#### Files to create / modify

- `apps/api/test/boot-lab.e2e-spec.ts` · `apps/api/test/validation-error.e2e-spec.ts` ·
  `.github/workflows/ci.yml` (e2e job if not yet present)

#### Agent prompt

````
You are a senior test engineer proving boot-failure behavior continuously.

PROJECT: nest-config-example.

CURRENT PHASE: 3 (boot-lab) - Task 3.4 of 5 (MIDDLE)

PRECONDITIONS
- Task 3.3 done: endpoints live; probes runnable via the compiled build.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §11.4, §16 rows API e2e
- apps/api/probes/scenarios.ts (the registry drives the assertions)

TASK
Registry-driven spawn e2e plus the module-compilation failure harness.

DELIVERABLES

1. `test/boot-lab.e2e-spec.ts`: build the api first (probe artifact), then for EVERY registry
   scenario: spawn the probe (serially, one at a time, generous timeout), assert
   expected.exitClass, detected codes == expected.issueCodes, plantedSecret absent when declared,
   and for hook-observability that the hook JSON line appeared AND the exit was still non-zero.
   Each it() carries a scenario comment.
2. `test/validation-error.e2e-spec.ts`: Test.createTestingModule importing
   BymaxConfigModule.forRoot with a small schema and a source violating two leaves; expect
   compile() to reject; assert instanceof BymaxConfigValidationError, error.code, issues[] shape
   (path, variable, code, message), and that no source value string appears in any message.
3. CI: ensure an `e2e-api` job exists (append; existing names untouched) running the e2e config
   sequentially.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Probes strictly serial; maxWorkers '50%'; no parallel suites.
- No em dashes; scenario comments mandatory.

Verification:
- `pnpm --filter @nest-config-example/api test:e2e` - green locally
- CI run on the branch - e2e job green

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 3.4 ✅ <date> <summary>`.
4. Commit: `test(api): scenario-driven boot e2e and validation-error harness (3.4)`.
````

---

### Task 3.5: Phase close: audit, dashboards, PR with Copilot review

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: S
- **Depends on**: 3.1, 3.2, 3.3, 3.4

#### Description

Standard phase close for the Boot Lab.

#### Acceptance criteria

- [x] All tasks ✅; plan Definition of done re-verified; matrix rows 20..29, 34 (and 4, 9 where
      exercised) confirmed covered in the spec.
- [x] Dashboards synced; PR opened with the Copilot review requested; local gates green (lint,
      typecheck, format, 76 unit, 14 e2e, invariants clean). Merge, CI-green wait, and branch
      deletion are owned by the orchestrator.

#### Files to create / modify

- `docs/tasks/phase-03-boot-lab.md` · `docs/DEVELOPMENT_PLAN.md` · `docs/tasks/README.md` ·
  `docs/TECHNICAL_SPECIFICATION.md` (matrix)

#### Agent prompt

````
You are the phase-close auditor.

PROJECT: nest-config-example.

CURRENT PHASE: 3 (boot-lab) - Task 3.5 of 5 (LAST, phase close)

PRECONDITIONS
- Tasks 3.1-3.4 ✅ on feat/phase-03-boot-lab.

REQUIRED READING (only these):
- This phase file; docs/DEVELOPMENT_PLAN.md §5 Phase 03 + §6

TASK
Audit, flip matrix rows, sync dashboards, PR with Copilot review, merge on green.

DELIVERABLES

1. Re-run unit + e2e gates; confirm every scenario proof (especially secret-never-echoed) in the
   PR body.
2. Spec §7 rows 20..29, 34 verified; dashboards (header ✅ 5/5, plan §1 P3 ✅ + Active phase P4,
   README mirror). Commit `docs(plan): mark phase 03 complete (3.5)`.
3. `gh pr create`; request the GitHub Copilot review; address all findings; merge on green with
   --squash --delete-branch; verify branch deletion.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Never merge with failing/pending checks.

Verification:
- `gh pr view <PR#> --json state` - MERGED
- `git switch main && git pull && pnpm --filter @nest-config-example/api test:e2e` - green

Completion Protocol:
1. Status ✅ here; Progress 5/5; Completion log for 3.5.
2. Plan §1: P3 ✅, Active phase P4.
````

## Completion log

<!-- Append-only: - N.M ✅ YYYY-MM-DD <one-line summary> -->

- 3.1 ✅ 2026-07-17 Probe binary + eight-scenario registry; unified probe/app build (dist/probes); all scenarios verified (valid exits 0, failures print the value-free report, planted secret absent).
- 3.2 ✅ 2026-07-17 Probe runner (explicit-env isolation, hard timeout, single-flight lock, outcome classification), ring-buffer run store, injectable spawn seam; 16 unit specs green.
- 3.3 ✅ 2026-07-17 Boot Lab controller (scenarios/run/runs), shared Zod pipe, feature-flag guard (403), report extractor + proofs (expected codes matched, planted secret absent); 200/400/403/404/409 covered; live curl verified.
- 3.4 ✅ 2026-07-17 Registry-driven spawn e2e (all 8 scenarios serial: exit class, codes, aggregation count, secret absence, hook capture, legacy naming) + module-compilation harness asserting the structured value-free BymaxConfigValidationError; run-e2e-api enabled in CI.
- 3.5 ✅ 2026-07-17 Phase close: acceptance audit, spec matrix rows 20..29/34/4/9 confirmed covered, dashboards synced, /security-review and /bymax-quality:code-review at zero findings; PR opened and Copilot review requested (merge owned by the orchestrator).
