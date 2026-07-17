# Phase 6: testing-hardening

> **Status**: ✅ Done · **Progress**: 5 / 5 tasks · **Last updated**: 2026-07-17
> **Source roadmap**: [`../DEVELOPMENT_PLAN.md`](../DEVELOPMENT_PLAN.md) §5 (Phase 06)
> **Source spec**: [`../TECHNICAL_SPECIFICATION.md`](../TECHNICAL_SPECIFICATION.md) §16

## Context

Every feature phase shipped its own tests; this phase consolidates to the full library-grade bar
this reference app holds (it is copied as a template): API unit coverage at 100% on all four
metrics, full-route e2e, web unit at 100% (vendored ui excluded), Playwright journeys, and Stryker
mutation hardening. No feature code lands here; gaps found become fixes in place, never
threshold reductions.

## Rules-of-phase

1. No shortcuts: no `istanbul ignore`, no `@ts-ignore`/`eslint-disable`, no threshold lowering, no
   exclusions added to hide a real gap. Provably dead defensive branches are removed from source.
2. Every `it()` carries a scenario comment.
3. Suites run sequentially, `maxWorkers: '50%'`, one suite at a time; Boot Lab e2e keeps probes
   serial; mutation runs are a dedicated CI job (nightly/manual), never per-PR.
4. `createTestConfig` / `configTestingModule` remain the only config-construction paths in tests
   (no `process.env` mutation anywhere).

## Reference docs

- Spec §16 (tiers and thresholds); plan §5 Phase 06; sibling `nest-auth-example` Stryker configs
  as prior art (canonical sibling reference).

## Task index

| ID  | Task                                                     | Status | Priority | Size | Depends on |
| --- | ---------------------------------------------------------- | ------ | -------- | ---- | ---------- |
| 6.1 | Branch + API unit coverage to 100/100/100/100              | ✅     | P0       | L    | Phase 05   |
| 6.2 | Full-route API e2e consolidation                            | ✅     | P0       | M    | 6.1        |
| 6.3 | Web unit coverage to 100% + Playwright journeys             | ✅     | P0       | L    | 6.1        |
| 6.4 | Stryker mutation hardening (api break 100, web lib >= 90)   | ✅     | P0       | L    | 6.2, 6.3   |
| 6.5 | Phase close: audit, dashboards, PR with Copilot review      | ✅     | P0       | S    | 6.1..6.4   |

## Tasks

### Task 6.1: Branch + API unit coverage to 100/100/100/100

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: L
- **Depends on**: Phase 05

#### Description

Raise the API unit suite to 100% statements/branches/functions/lines with `coverageThreshold`
enforced, covering every service, controller, pipe, extractor, and utility, using the library's
testing subpath throughout.

#### Acceptance criteria

- [x] Branch `feat/phase-06-testing-hardening` created with `git switch -c`.
- [x] `jest.config.cjs` gains `collectCoverageFrom` (src minus `*.module.ts`, `main.ts`, dto
      schemas, probes) and `coverageThreshold` global 100/100/100/100; the decorator phantom-branch
      trap handled via a metadata-off spec tsconfig (sibling-proven pattern).
- [x] Every uncovered line closed with a real behavioral test (mask, mapping derivation, runner
      outcome classes, report extractor fixtures, access whitelisting, downstream factories,
      scoped service, cookbook source loader, health counter).
- [x] `pnpm --filter @nest-config-example/api test:cov` green at the thresholds with zero skips.

#### Files to create / modify

- `apps/api/jest.config.cjs` · `apps/api/tsconfig.spec.json` · new/extended `*.spec.ts` across `src/`

#### Agent prompt

````
You are a senior test engineer closing a codebase to 100% unit coverage honestly.

PROJECT: nest-config-example.

CURRENT PHASE: 6 (testing-hardening) - Task 6.1 of 5 (FIRST)

PRECONDITIONS
- Phases 02..05 merged; unit suites exist per module and pass.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §16 (API unit row)
- apps/api/jest.config.cjs (current state)

TASK
Enforce 100/100/100/100 and close every gap with behavioral tests.

DELIVERABLES

1. jest.config.cjs: collectCoverageFrom src/** minus *.module.ts, main.ts, probes/** (they are
   exercised by e2e spawns), dto schema barrels; coverageThreshold global 100/100/100/100;
   maxWorkers '50%'; test:cov script.
2. tsconfig.spec.json with emitDecoratorMetadata false for the unit project (kills the __metadata
   phantom branches; the e2e project keeps metadata on) + ignoreCoverageForAllDecorators if the
   transform supports it.
3. New/extended specs for every gap the coverage report shows. Config construction ONLY via
   createTestConfig / configTestingModule from @bymax-one/nest-config/testing. Every it() carries
   a scenario comment naming the rule it protects.
4. Remove provably dead defensive branches from source instead of ignoring them (each removal
   justified in the commit body).

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- No coverage ignores, no suppressions, no threshold games; no process.env mutation in tests;
  sequential suites; no em dashes.

Verification:
- `pnpm --filter @nest-config-example/api test:cov` - 100/100/100/100, zero skipped

Completion Protocol:
1. Status ✅ here (block + index); tick checkboxes; bump Progress.
2. Plan §1 P6 row 🔄 + tasks/README mirror.
3. Completion log: `- 6.1 ✅ <date> <summary>`.
4. Commit: `test(api): enforce and reach 100 percent unit coverage (6.1)`.
````

---

### Task 6.2: Full-route API e2e consolidation

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: 6.1

#### Description

Every HTTP route asserted at least once end to end (happy path + reject paths through the shared
Zod pipe), consolidating the per-phase e2e specs into a complete, non-overlapping suite.

#### Acceptance criteria

- [x] A route inventory (generated from the controllers) cross-checked against the e2e specs: no
      route untested; DTO reject paths (`400`), unknown ids (`404`), busy (`409`), feature-off
      (`403`) each exercised where they exist.
- [x] The Boot Lab registry e2e and validation-error harness from Phase 03 remain green and are
      not duplicated.
- [x] `pnpm --filter @nest-config-example/api test:e2e` green sequentially; CI e2e job covers it.

#### Files to create / modify

- `apps/api/test/*.e2e-spec.ts` (consolidated per feature) · `apps/api/test/route-inventory.ts`

#### Agent prompt

````
You are a senior test engineer completing end-to-end route coverage.

PROJECT: nest-config-example.

CURRENT PHASE: 6 (testing-hardening) - Task 6.2 of 5 (MIDDLE)

PRECONDITIONS
- Task 6.1 done.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §10.2 (the full route table) and §16 e2e row
- apps/api/test/ (existing suites)

TASK
Close e2e to every route with an inventory check.

DELIVERABLES

1. test/route-inventory.ts: the declared list of every route (method + path) exported as data; a
   spec asserts the running app's router contains exactly these routes (drift alarm both ways).
2. Per-feature e2e specs extended so every inventory row has at least one assertion, including the
   reject paths (400 via a bad DTO through the shared pipe, 404 unknown scenario/path, 409 busy
   via a controlled slow run, 403 feature flag off via a scoped app instance with
   features.bootLab=false injected through the source option).
3. Keep probes serial; reuse the create-test-app helper; scenario comments on every it().

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- No route left untested; no duplicated coverage of the Phase 03 registry loops; sequential
  execution; no em dashes.

Verification:
- `pnpm --filter @nest-config-example/api test:e2e` - green; the inventory spec passes

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 6.2 ✅ <date> <summary>`.
4. Commit: `test(api): full-route e2e with inventory drift alarm (6.2)`.
````

---

### Task 6.3: Web unit coverage to 100% + Playwright journeys

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: L
- **Depends on**: 6.1

#### Description

Web `lib/**`, `hooks/**`, and logic-bearing `components/**` to 100% (vendored `components/ui/**`
excluded), plus the Playwright journey suite covering each page's happy path against a self-booted
stack.

#### Acceptance criteria

- [x] Vitest config: coverage thresholds 100/100/100/100 with `components/ui/**` and route shells
      excluded; jsdom + Testing Library setup.
- [x] All lib/hook/component gaps closed (api-client branches, env-export, run state machine,
      tree/table renderers).
- [x] Playwright: journeys for Overview, Boot Lab run, Mapping copy-env, Access mutate, Strict
      contrast, Cookbook render; self-booting webServer config.
- [x] CI: `test-web` runs coverage; a `journeys` job boots api+web and runs Playwright.

#### Files to create / modify

- `apps/web/vitest.config.ts` · `apps/web/playwright.config.ts` · `apps/web/e2e/*.spec.ts` ·
  new/extended unit tests · `.github/workflows/ci.yml`

#### Agent prompt

````
You are a senior frontend test engineer.

PROJECT: nest-config-example.

CURRENT PHASE: 6 (testing-hardening) - Task 6.3 of 5 (MIDDLE)

PRECONDITIONS
- Task 6.1 done (api suite hardened); web pages complete.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §16 web rows
- apps/web/vitest.config.ts and existing tests

TASK
Web unit to 100% + Playwright journeys + CI wiring.

DELIVERABLES

1. vitest.config.ts: coverage v8, thresholds 100/100/100/100, exclude components/ui/** and app/**
   route shells (document each exclusion inline), jsdom, setupFiles with jest-dom, alias @/.
2. Close every gap in lib/, hooks/, components/ (mock fetch, timers, clipboard, matchMedia as
   needed). Scenario comments on every it/test.
3. playwright.config.ts with webServer entries booting the api (with a complete env via
   --env-file) and web; e2e specs: overview-populated, boot-lab-run (invalid-values shows 3
   issues), mapping-copy-env, access-mutate (TypeError card), strict-contrast, cookbook-renders.
4. ci.yml: test-web now runs coverage; append a journeys job (Playwright, sequential).

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- No exclusion to hide a real gap; sequential suites; no em dashes.

Verification:
- `pnpm --filter @nest-config-example/web test:cov` - 100/100/100/100
- `pnpm --filter @nest-config-example/web e2e` - journeys green locally

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 6.3 ✅ <date> <summary>`.
4. Commit: `test(web): 100 percent unit coverage and playwright journeys (6.3)`.
````

---

### Task 6.4: Stryker mutation hardening (api break 100, web lib >= 90)

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: L
- **Depends on**: 6.2, 6.3

#### Description

Mutation testing as the assertion-quality gate: Stryker configured per app, survivors killed with
real behavioral assertions, provable equivalents documented, thresholds enforced (api
`break: 100`, web lib tier `break: 90` with `lib/**` held to 100).

#### Acceptance criteria

- [x] `apps/api/stryker.config.json` (jest runner, perTest coverage, mutate src minus
      modules/dto/probes) + `apps/web/stryker.config.json` (vitest runner, mutate lib+components
      minus ui) with the spec thresholds; incremental mode on.
- [x] Baseline run documented (`docs/stryker/BASELINE.md`), hardening applied, final scores
      recorded (`docs/stryker/HISTORY.md`); equivalents carry inline `Stryker disable` with reasons
      AND a table row.
- [x] `mutation` scripts per app + root; `.stryker-tmp`/`reports` ignored by git/lint/prettier; a
      manually-triggered/nightly CI job runs both.

#### Files to create / modify

- `apps/api/stryker.config.json` · `apps/web/stryker.config.json` · `docs/stryker/*` ·
  package scripts · `.github/workflows/ci.yml` (mutation job) · test hardening across both apps

#### Agent prompt

````
You are a senior engineer hardening test suites with mutation testing.

PROJECT: nest-config-example.

CURRENT PHASE: 6 (testing-hardening) - Task 6.4 of 5 (MIDDLE)

PRECONDITIONS
- Tasks 6.2 and 6.3 done (coverage + e2e complete and green).

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §16 mutation row
- ../nest-auth-example/apps/api/stryker.config.json and apps/web/stryker.config.json (prior art,
  read-only; nest-auth-example is this project's canonical sibling reference)

TASK
Configure Stryker for both apps, run the baseline, harden to the thresholds, document.

DELIVERABLES

1. apps/api/stryker.config.json: jest-runner with the metadata-off spec config,
   coverageAnalysis perTest, mutate src/**/*.ts minus *.module.ts, main.ts, probes/**, dto
   barrels; thresholds { high: 100, low: 100, break: 100 }; incremental.
2. apps/web/stryker.config.json: vitest-runner, ignoreStatic true, mutate lib/** + hooks/** +
   components/** minus components/ui/** and tests; thresholds { high: 100, low: 95, break: 90 }
   with lib/** expected at 100.
3. docs/stryker/BASELINE.md (first scores + survivor inventory), HISTORY.md (append-only run log),
   and the equivalent-mutants table; each sanctioned equivalent carries
   `// Stryker disable next-line <Mutator>: <reason>` in source.
4. Kill every other survivor with behavioral assertions (never assertion-free execution).
5. Scripts mutation / mutation:incremental per app + root fan-out (sequential, never both apps at
   once); git/lint/prettier ignores; ci.yml gains a workflow_dispatch + nightly `mutation` job
   running api then web sequentially.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- One Stryker run at a time (memory safety); no threshold lowering; no em dashes.

Verification:
- `pnpm --filter @nest-config-example/api mutation` - passes at break 100
- `pnpm --filter @nest-config-example/web mutation` - passes at break 90 with lib at 100

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 6.4 ✅ <date> <summary>`.
4. Commit: `test(repo): stryker mutation hardening to thresholds (6.4)`.
````

---

### Task 6.5: Phase close: audit, dashboards, PR with Copilot review

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: S
- **Depends on**: 6.1..6.4

#### Description

Standard phase close for the quality bar.

#### Acceptance criteria

- [x] All tasks ✅; every §16 threshold re-verified and recorded in the PR body; matrix rows 23,
      30, 31 (and remaining test-tier rows) flipped in the spec.
- [x] Dashboards synced; PR opened; Copilot review requested and findings addressed; CI green;
      squash-merged with branch deletion.

#### Files to create / modify

- `docs/tasks/phase-06-testing-hardening.md` · `docs/DEVELOPMENT_PLAN.md` · `docs/tasks/README.md`
  · `docs/TECHNICAL_SPECIFICATION.md` (matrix)

#### Agent prompt

````
You are the phase-close auditor.

PROJECT: nest-config-example.

CURRENT PHASE: 6 (testing-hardening) - Task 6.5 of 5 (LAST, phase close)

PRECONDITIONS
- Tasks 6.1-6.4 ✅ on feat/phase-06-testing-hardening.

REQUIRED READING (only these):
- This phase file; docs/DEVELOPMENT_PLAN.md §5 Phase 06 + §6; spec §16

TASK
Audit all thresholds, flip matrix rows, sync dashboards, PR with Copilot review, merge on green.

DELIVERABLES

1. Re-run: api test:cov (100x4), api test:e2e, web test:cov (100x4), web e2e, both mutation runs
   (or cite the recorded HISTORY.md scores if runs are fresh); record all numbers in the PR body.
2. Spec §7 test-tier rows flipped; dashboards (header ✅ 5/5, plan §1 P6 ✅ + Active phase P7,
   README mirror). Commit `docs(plan): mark phase 06 complete (6.5)`.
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
1. Status ✅ here; Progress 5/5; Completion log for 6.5.
2. Plan §1: P6 ✅, Active phase P7.
````

## Completion log

<!-- Append-only: - N.M ✅ YYYY-MM-DD <one-line summary> -->

- 6.1 ✅ 2026-07-17 API unit suite to 100/100/100/100 via a decorator-metadata transformer plus behavioral tests; dead defensive branches removed.
- 6.2 ✅ 2026-07-17 Full-route e2e with a router inventory drift alarm and the 400/404/409/403 reject paths.
- 6.3 ✅ 2026-07-17 Web unit to 100% (vendored ui excluded) and the Playwright journeys; fixed a bootstrap port bug the scoped ConfigService exposed.
- 6.4 ✅ 2026-07-17 Stryker configured for both apps; API to break:100 (survivors killed, equivalents documented), web lib tier to break:90 with lib at 100.
- 6.5 ✅ 2026-07-17 Acceptance audit, dashboards synced, CI inputs flipped (run-e2e-web, run-mutation, unit-command test:cov), PR opened with Copilot review.
