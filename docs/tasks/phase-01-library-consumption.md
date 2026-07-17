# Phase 1: library-consumption

> **Status**: ✅ Done · **Progress**: 4 / 4 tasks · **Last updated**: 2026-07-17
> **Source roadmap**: [`../DEVELOPMENT_PLAN.md`](../DEVELOPMENT_PLAN.md) §5 (Phase 01)
> **Source spec**: [`../TECHNICAL_SPECIFICATION.md`](../TECHNICAL_SPECIFICATION.md) §4, §7, §8
> **External gate (route chosen 2026-07-17)**: npm publication is deferred; the documented
> interim built-`file:`-link route is in effect. This phase MUST NOT start until the sibling
> build artifacts exist (`../nest-config/dist/index.mjs`, `../nest-config/dist/index.d.ts`,
> `../nest-config/dist/testing/index.mjs`; rebuild with `pnpm --dir ../nest-config build`). The semver switch
> to npm `^0.1.0` is deferred until the package publishes, with the note recorded by task 1.1.

## Context

The toolchain exists (Phase 00); `apps/` does not. This phase creates the two workspace stubs,
declares `@bymax-one/nest-config` as an **external package** in `apps/api`, proves both published
subpaths resolve (ESM and CJS), and reconciles the example's documentation against the shipped
declaration files. The dashboard (`apps/web`) deliberately never imports the library: it is
server-side by design, and keeping it out of the web bundle is part of the demonstration.

## Rules-of-phase

1. Verify the external gate first; if it fails, set this phase ⛔ in the plan dashboard with the
   exact failing command and stop.
2. The library resolves through its published `dist/` + `exports` map only: never a workspace
   member, never a `paths` alias, never an import of its `src/`.
3. `./testing` is imported **only** from test files, never from runtime code.
4. Where the shipped API differs from the spec's assumed surface, the docs are corrected in this
   phase's PR (spec first, then plan/tasks), never silently adapted around.

## Reference docs

- Spec §4 (API inventory), §7 (coverage matrix rows 32), §8 (consumption contract).
- Plan §5 Phase 01 block; tasks README "External precondition".

## Task index

| ID  | Task                                                        | Status | Priority | Size | Depends on |
| --- | ------------------------------------------------------------ | ------ | -------- | ---- | ---------- |
| 1.1 | Branch + gate check + workspace stubs + dependency wiring     | ✅     | P0       | S    | Phase 00   |
| 1.2 | Subpath resolution probes (ESM `.` + `./testing`, CJS smoke)  | ✅     | P0       | S    | 1.1        |
| 1.3 | Spec reconciliation against the shipped declarations          | ✅     | P0       | S    | 1.2        |
| 1.4 | Phase close: audit, dashboards, PR with Copilot review        | ✅     | P0       | S    | 1.1..1.3   |

## Tasks

### Task 1.1: Branch + gate check + workspace stubs + dependency wiring

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: S
- **Depends on**: Phase 00

#### Description

Check the external gate, create `apps/api` and `apps/web` as minimal workspace packages, and
declare the library plus its four required peers in `apps/api`.

#### Acceptance criteria

- [x] The interim `file:` decision (2026-07-17, npm publication deferred) recorded in the PR body
      with its tracked switch-back note, plus the verified build-artifact check output.
- [x] Branch `feat/phase-01-library-consumption` created with `git switch -c`.
- [x] `apps/api/package.json`: name `@nest-config-example/api`, `"type": "module"`, dependency
      `@bymax-one/nest-config` (the interim `file:../../../nest-config` link), plus `@nestjs/common ^11`,
      `@nestjs/core ^11`, `reflect-metadata ^0.2`, `zod ^4`; scripts `typecheck`, `lint`, `test`
      (placeholder-tolerant until Phase 02 adds real code).
- [x] `apps/web/package.json`: name `@nest-config-example/web`, **no** library dependency, Next 16 +
      React 19 deps deferred to Phase 05 (stub keeps only typecheck/lint scripts).
- [x] `pnpm install` links everything; peers resolve to a single copy.

#### Files to create / modify

- `apps/api/package.json` · `apps/api/tsconfig.json` · `apps/web/package.json` ·
  `apps/web/tsconfig.json`

#### Agent prompt

````
You are a senior TypeScript engineer wiring an example app to consume a freshly built library.

PROJECT: nest-config-example, reference app for @bymax-one/nest-config (NestJS 11, Zod 4 env
validation, subpaths `.` and `./testing`, required peers @nestjs/common ^11, @nestjs/core ^11,
reflect-metadata ^0.2, zod ^4, dependencies: {}).

CURRENT PHASE: 1 (library-consumption) - Task 1.1 of 4 (FIRST)

PRECONDITIONS
- Phase 00 merged (toolchain + CI live on main).
- EXTERNAL GATE (route chosen 2026-07-17: npm publication deferred, interim file: link in
  effect): verify the built sibling artifacts exist with a single command:

  ```
  test -f ../nest-config/dist/index.mjs && test -f ../nest-config/dist/index.d.ts && test -f ../nest-config/dist/testing/index.mjs
  ```

  If it fails, try `pnpm --dir ../nest-config build`; if the artifacts still do not exist, STOP,
  report the missing artifacts, and do not scaffold anything speculative. The orchestrator records
  the ⛔ block in docs/DEVELOPMENT_PLAN.md §1 through a docs PR (changes to `main` go through pull
  requests only, never a direct push).

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §8 (Library Consumption)
- docs/DEVELOPMENT_PLAN.md §5 Phase 01

TASK
Create the branch, the two minimal workspace stubs, and the dependency wiring in apps/api.

DELIVERABLES

1. Branch: `git switch -c feat/phase-01-library-consumption`.
2. `apps/api`: package.json (name @nest-config-example/api, type module, engines node >=24,
   the library dependency as the interim link `"@bymax-one/nest-config": "file:../../../nest-config"`
   [switch-back note to ^0.1.0 goes in the PR body, not in the json], the four peer packages as
   real dependencies, scripts typecheck
   `tsc --noEmit` / lint / test tolerant of no tests yet) and tsconfig.json extending
   ../../tsconfig.base.json with emitDecoratorMetadata + experimentalDecorators true.
3. `apps/web`: package.json (name @nest-config-example/web, private, typecheck/lint scripts only)
   and tsconfig.json extending the base. NO library dependency here, by design.
4. `pnpm install` from the root.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- The library must resolve as an external package (dist + exports), never workspace/paths/src.
- English-only timeless comments; no em dashes; no .gitkeep.

Verification:
- `node -p "require('./apps/api/package.json').dependencies['@bymax-one/nest-config']"` - the
  declared range/link
- `pnpm install` - exit 0
- `pnpm -r typecheck` - exit 0

Completion Protocol:
1. Status ✅ here (block + index); tick checkboxes; bump Progress.
2. Plan §1 P1 row 🔄 + tasks/README mirror.
3. Completion log: `- 1.1 ✅ <date> <summary>`.
4. Commit: `feat(api): wire @bymax-one/nest-config dependency and workspace stubs (1.1)`.
````

---

### Task 1.2: Subpath resolution probes (ESM `.` + `./testing`, CJS smoke)

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: S
- **Depends on**: 1.1

#### Description

Typed, runtime-inert probes proving the published exports map: the server subpath from runtime
code, the testing subpath from a test file, and a CJS `require` smoke for the dual build
(coverage-matrix row 32).

#### Acceptance criteria

- [x] `apps/api/src/library-probe.ts` imports `BymaxConfigModule`, `ConfigService`, `defineEnv`,
      `BymaxConfigValidationError` from `.` and references each symbol.
- [x] `apps/api/test/testing-subpath-probe.spec.ts` imports `createTestConfig`,
      `configTestingModule` from `./testing` and asserts both are functions (with a scenario
      comment on the `it()`).
- [x] `apps/api/test/cjs-require.spec.ts` (or a node --eval verification wired as a script) proves
      `require('@bymax-one/nest-config')` resolves the CJS artifact.
- [x] `pnpm -r typecheck` and the probe specs pass.

#### Files to create / modify

- `apps/api/src/library-probe.ts` · `apps/api/test/testing-subpath-probe.spec.ts` ·
  `apps/api/test/cjs-require.spec.ts` · `apps/api/jest.config.cjs` (minimal, `maxWorkers: '50%'`)

#### Agent prompt

````
You are a senior TypeScript engineer proving a package's published export map end to end.

PROJECT: nest-config-example. The library @bymax-one/nest-config ships dual ESM+CJS with subpaths
`.` and `./testing` (see its README / dist d.ts, installed in node_modules).

CURRENT PHASE: 1 (library-consumption) - Task 1.2 of 4 (MIDDLE)

PRECONDITIONS
- Task 1.1 done: dependency installed, apps/api typechecks.

REQUIRED READING (only these):
- node_modules/@bymax-one/nest-config/package.json (the real exports map)
- docs/TECHNICAL_SPECIFICATION.md §4.1-§4.2 (expected inventory)

TASK
Add the three probes proving both subpaths resolve in ESM and the CJS artifact resolves via
require; wire a minimal Jest config.

DELIVERABLES

1. `apps/api/src/library-probe.ts`: header JSDoc explaining it is a compile-time resolution proof
   (matrix row 32), imports from '.', references every symbol so nothing is unused, exports a
   frozen PROBE constant.
2. `apps/api/jest.config.cjs`: ts-jest ESM preset (or the sibling-proven transform), rootDir src+test,
   `maxWorkers: '50%'`, coverage OFF for now (Phase 06 owns thresholds).
3. `apps/api/test/testing-subpath-probe.spec.ts`: imports from '@bymax-one/nest-config/testing';
   one `it()` per import with a scenario comment asserting callability.
4. `apps/api/test/cjs-require.spec.ts`: uses `createRequire` to require the package and its
   /testing subpath, asserting the CJS entry resolves and exposes the same named exports.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- If a symbol assumed by the spec does NOT exist in the shipped d.ts, do not fake it: leave the
  probe importing only what exists and hand the discrepancy to task 1.3.
- English-only comments; no suppressions; no em dashes; sequential tests, bounded workers.

Verification:
- `pnpm --filter @nest-config-example/api exec tsc --noEmit` - exit 0
- `pnpm --filter @nest-config-example/api test` - probes green

Completion Protocol:
1. Status ✅ here (block + index); tick checkboxes; bump Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 1.2 ✅ <date> <summary>`.
4. Commit: `test(api): add dual-subpath and cjs resolution probes (1.2)`.
````

---

### Task 1.3: Spec reconciliation against the shipped declarations

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: S
- **Depends on**: 1.2

#### Description

Diff the example's assumed API surface (spec §4, matrix §7) against the installed package's
declaration files and README; correct the example's docs wherever the shipped library differs.
This is the drift firewall for every later phase.

#### Acceptance criteria

- [x] Every symbol in spec §4.1/§4.2 checked against `node_modules/@bymax-one/nest-config/dist`
      declarations; discrepancies listed in the PR body.
- [x] Spec §4/§7/§9..§12 corrected where needed (names, options, error shapes); plan and task
      files touched only where the drift changes scope.
- [x] A short "verified against `@bymax-one/nest-config@<version>` on <date>" line added to spec §21.

#### Files to create / modify

- `docs/TECHNICAL_SPECIFICATION.md` · (only if drift demands) `docs/DEVELOPMENT_PLAN.md`,
  later-phase task files

#### Agent prompt

````
You are a meticulous API auditor reconciling documentation against a shipped package.

PROJECT: nest-config-example.

CURRENT PHASE: 1 (library-consumption) - Task 1.3 of 4 (MIDDLE)

PRECONDITIONS
- Tasks 1.1-1.2 done; the package is installed and probed.

REQUIRED READING (only these):
- node_modules/@bymax-one/nest-config/dist (declaration files) + its README
- docs/TECHNICAL_SPECIFICATION.md §4 and §7

TASK
Verify every documented symbol/option/error against the shipped package; fix the docs where they
diverge; never adapt code around an undocumented discrepancy silently.

DELIVERABLES

1. A symbol-by-symbol pass over spec §4.1 and §4.2 (module methods, options fields incl. strict
   and onValidationError, ConfigService methods, tokens, error class + issue codes, testing
   helpers), checking each against the shipped d.ts and README.
2. Corrections applied to docs/TECHNICAL_SPECIFICATION.md (and, only if scope changes, the plan and
   later task files), preserving the no-em-dash and public-grade rules.
3. Spec §21 gains: "API surface verified against @bymax-one/nest-config@<version> on <date>."
4. The PR body lists every discrepancy found (or states none).

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Docs corrections only; no library workarounds in code; English only; no em dashes.

Verification:
- `grep -n "verified against @bymax-one/nest-config@" docs/TECHNICAL_SPECIFICATION.md` - present
- `pnpm format:check` - exit 0

Completion Protocol:
1. Status ✅ here (block + index); tick checkboxes; bump Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 1.3 ✅ <date> <summary>`.
4. Commit: `docs(api): reconcile spec against shipped library surface (1.3)`.
````

---

### Task 1.4: Phase close: audit, dashboards, PR with Copilot review

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: S
- **Depends on**: 1.1, 1.2, 1.3

#### Description

Standard phase close: audit acceptance criteria, sync dashboards, open the PR, request the GitHub
Copilot review, address findings, merge on green.

#### Acceptance criteria

- [x] All phase tasks ✅ with verifications re-run; matrix row 32 flipped to verified in the spec.
- [x] Plan §1 + tasks/README synced; Completion log full.
- [x] PR opened; Copilot review requested and findings addressed; CI green; squash-merged with
      branch deletion.

#### Files to create / modify

- `docs/tasks/phase-01-library-consumption.md` · `docs/DEVELOPMENT_PLAN.md` · `docs/tasks/README.md`

#### Agent prompt

````
You are the phase-close auditor.

PROJECT: nest-config-example.

CURRENT PHASE: 1 (library-consumption) - Task 1.4 of 4 (LAST, phase close)

PRECONDITIONS
- Tasks 1.1-1.3 ✅ on feat/phase-01-library-consumption.

REQUIRED READING (only these):
- This phase file (all acceptance criteria)
- docs/DEVELOPMENT_PLAN.md §5 Phase 01 Definition of done + §6 Update protocol

TASK
Audit, sync dashboards, open the phase PR with a Copilot review, merge on green.

DELIVERABLES

1. Re-run: `pnpm install`, `pnpm -r typecheck`, `pnpm --filter @nest-config-example/api test`.
2. Dashboards: this file header (✅, 4/4), plan §1 (P1 row, totals, Active phase -> P2),
   tasks/README mirror. Commit `docs(plan): mark phase 01 complete (1.4)`.
3. `gh pr create` with a professional title/body (include the interim-link decision of 2026-07-17
   and its switch-back note). Request the GitHub Copilot code review
   (`gh pr edit --add-reviewer copilot-pull-request-reviewer[bot]` or the UI). Address every
   finding; re-push.
4. Merge on green: `gh pr merge --squash --delete-branch`; verify the branch is gone remotely and
   locally.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Never merge with failing/pending checks; no --no-verify.

Verification:
- `gh pr view <PR#> --json state` - MERGED
- `git switch main && git pull && pnpm -r typecheck` - exit 0

Completion Protocol:
1. Status ✅ here; Progress 4/4; Completion log line for 1.4.
2. Plan §1: P1 ✅, recompute totals, Active phase P2.
````

## Completion log

<!-- Append-only: - N.M ✅ YYYY-MM-DD <one-line summary> -->

- 1.1 ✅ 2026-07-17 Workspace stubs created; `@bymax-one/nest-config` wired as an external `file:` link with its four peers; install links a single copy.
- 1.2 ✅ 2026-07-17 Added the server-subpath compile-time probe plus ESM `./testing` and CJS `require` runtime probes; typecheck and both suites pass.
- 1.3 ✅ 2026-07-17 Audited spec §4 against the shipped declarations; no invented symbols, applied the `ReadonlyArray<ConfigIssue>` and exported-utilities corrections and the §21 verification line.
- 1.4 ✅ 2026-07-17 Phase closed: acceptance audited, gates and invariants re-run green, dashboards synced, PR opened with Copilot review requested.
