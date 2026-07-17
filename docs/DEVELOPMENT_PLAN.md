# nest-config-example: Development Plan

> **Scope:** the master phased plan for building `nest-config-example`, the reference application
> for [`@bymax-one/nest-config`](https://github.com/bymaxone/nest-config).
> **Source of truth:** [`TECHNICAL_SPECIFICATION.md`](TECHNICAL_SPECIFICATION.md) (the product
> blueprint). This file is the execution roadmap that decomposes it; per-phase task files live in
> [`docs/tasks/`](tasks/).
> **Targeted library version:** `@bymax-one/nest-config@0.1.0`, consumed via the documented
> interim built-`file:`-link to the sibling checkout (**npm publication deferred by decision of
> 2026-07-17**; see the external precondition below).
> **Document version:** 1.0.0 · 2026-07-06 · authored before implementation.

**Status legend (one legend everywhere):** 📋 ToDo · 🔄 In Progress · 👀 Review · ✅ Done · ⛔ Blocked · 🟡 Partial

---

## 1. Progress dashboard

> **Progress:** 1 / 8 phases complete (13%) · 5 / 38 tasks
> **Active phase:** P1 library-consumption
> **Blockers:** none — the interim built-`file:`-link route was chosen on 2026-07-17 (see below);
> the Phase 01 external gate (sibling build artifacts) is currently satisfied

| ID  | Phase               | Tasks file                        | Status | Progress | Size | Last updated |
| --- | ------------------- | --------------------------------- | ------ | -------- | ---- | ------------ |
| P0  | repo-foundation     | `phase-00-repo-foundation.md`     | ✅     | 5/5      | M    | 2026-07-17   |
| P1  | library-consumption | `phase-01-library-consumption.md` | 📋     | 0/4      | S    | 2026-07-06   |
| P2  | api-config-wiring   | `phase-02-api-config-wiring.md`   | 📋     | 0/5      | L    | 2026-07-06   |
| P3  | boot-lab            | `phase-03-boot-lab.md`            | 📋     | 0/5      | L    | 2026-07-06   |
| P4  | access-composition  | `phase-04-access-composition.md`  | 📋     | 0/5      | M    | 2026-07-06   |
| P5  | web-dashboard       | `phase-05-web-dashboard.md`       | 📋     | 0/6      | L    | 2026-07-06   |
| P6  | testing-hardening   | `phase-06-testing-hardening.md`   | 📋     | 0/5      | XL   | 2026-07-06   |
| P7  | docs-readme-audit   | `phase-07-docs-readme-audit.md`   | 📋     | 0/3      | M    | 2026-07-06   |

### External precondition (not a phase of this plan)

`@bymax-one/nest-config` is developed in its own repository. **Decision (2026-07-17): npm
publication is deferred; the documented interim route (spec §8.1) is in effect** — `apps/api`
consumes a `file:` link to the **built** sibling checkout (`file:../../../nest-config`, v0.1.0).
Phase 01's gate is therefore that the sibling build artifacts exist
(`../nest-config/dist/index.mjs`, `../nest-config/dist/index.d.ts`,
`../nest-config/dist/testing/index.mjs`), rebuildable with
`pnpm --dir ../nest-config build`. No phase is blocked on publication; the switch to npm `^0.1.0`
is a tracked follow-up when the package publishes. Phase 00 is never blocked.

---

## 2. Dependency graph

```
P0 ──► P1 ──► P2 ──┬──► P3 ──┐
                   └──► P4 ──┼──► P5 ──► P6 ──► P7
(built @bymax-one/nest-config, file: link) ──► P1
```

Reading: the toolchain (P0) precedes everything and is never blocked. Library consumption (P1)
gates all product phases and is itself gated on the built sibling checkout. The API's own config wiring (P2) is the
foundation both feature tracks build on: the Boot Lab (P3) and the access/composition surface (P4)
are independent of each other. The dashboard (P5) needs both tracks' endpoints. The consolidated
quality bar (P6) needs the finished apps; docs and the export audit (P7) land last.

## 3. Parallelization notes

- **P3 and P4 are code-parallel** after P2 (disjoint modules: `boot-lab/`+`probes/` vs
  `access/`+`downstream/`+`scoped/`+`mapping/`). Under a one-implementer-at-a-time execution model
  they simply run in numeric order.
- **P5 may scaffold its shell** (layout, design system, api-client) against P2's endpoints while
  P3/P4 finish, but its pages have hard data dependencies: Boot Lab page needs P3, Access page
  needs P4.
- **Test execution is never parallel across suites**: one suite at a time, Jest/Vitest
  `maxWorkers: '50%'` baked into configs, `NODE_OPTIONS=--max-old-space-size=4096` as a guard.
  Boot Lab e2e serializes its probe spawns (one child process at a time).
- Each feature phase ships its own happy-path tests; P6 is consolidation to the full bar, not
  "write all tests at the end".

## 4. Global conventions

| Concern         | Convention                                                                                                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Package manager | `pnpm` (exact pin via `packageManager`), workspaces `apps/*`                                                                                                                                                                    |
| Runtime         | Node `>= 24` (`.nvmrc` = `24`, `engines.node`, CI `node-version: 24`, `cache: pnpm`)                                                                                                                                            |
| Language        | TypeScript 5.9 strict + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes`; ESM everywhere                                                                                                                               |
| Lint / format   | ESLint 9 flat (typeChecked, scoped to `*.ts`/`*.tsx`) + Prettier; zero warnings; no `@ts-ignore`/`eslint-disable`                                                                                                               |
| Comments        | English only, timeless: no plan/phase/task references in committed code or config                                                                                                                                               |
| Sizing          | functions ≤ 50 lines, files ≤ 800; `@fileoverview` + `@layer` header per file; JSDoc on exports                                                                                                                                 |
| Commits         | Conventional Commits (husky + commitlint); **never any Co-Authored-By / AI-attribution trailer**                                                                                                                                |
| Branch & PR     | one branch per phase (`git switch -c feat/phase-NN-<slug>`, never `git checkout -b`); one PR per phase; **GitHub Copilot code review requested on every PR**, all findings addressed; merge only with CI green                  |
| CI              | `ci.yml` exists from Phase 00 and gates every PR from the first one; `codeql.yml` + `scorecard.yml` ship day one with jobs **conditioned on the repository being public**, so they activate automatically when visibility flips |
| Library dep     | external package only (npm `^0.1.0`; interim built `file:` link allowed, tracked switch); never a workspace member or `paths` alias                                                                                             |
| Test bar        | library-grade: API unit 100% (4 metrics) + full-route e2e + type-level probes; web unit 100% (vendored `components/ui/**` excluded) + Playwright journeys; Stryker in P6 (api `break: 100`, web lib tier ≥ 90)                  |
| Datastores      | none (no Docker); connection-string envs are validated, never dialed                                                                                                                                                            |
| API docs        | no Swagger; JSDoc controllers + Zod DTOs                                                                                                                                                                                        |
| Placeholders    | no `.gitkeep`, no empty scaffolding directories                                                                                                                                                                                 |

---

## 5. Phase detail

### Phase 00 · repo-foundation (M)

- **Goal:** a buildable pnpm monorepo with the full Bymax toolchain and CI gating from the very
  first PR.
- **Scope (in):** root `package.json` (workspaces, scripts), `pnpm-workspace.yaml`, `.nvmrc`,
  `.npmrc`, `tsconfig.base.json`, ESLint flat config, Prettier, husky + commitlint + lint-staged,
  `.gitmessage`, `renovate.json`, `.editorconfig`, `.gitignore`, LICENSE (MIT), README stub,
  CHANGELOG, CONTRIBUTING, CLAUDE.md/AGENTS.md stubs; `.github/workflows/ci.yml` (lint + typecheck
  - format:check now; test/build jobs appended as apps land); `codeql.yml` + `scorecard.yml`
    public-gated; `dependabot.yml`.
- **Definition of done:** clean checkout passes `pnpm install`, `pnpm lint`, `pnpm typecheck`,
  `pnpm format:check`; the phase PR itself runs green CI; commit hooks enforce Conventional
  Commits.
- **References:** spec §6, §17.
- **External gate:** none.

### Phase 01 · library-consumption (S)

- **Goal:** `apps/api` consumes `@bymax-one/nest-config` as an external package and both subpaths
  resolve; the API surface assumed by the spec is reconciled against the shipped declarations.
- **Scope (in):** verify the built sibling checkout (the gate); minimal `apps/api`
  and `apps/web` workspace stubs so dependency wiring has a home; declare the dependency + the four
  required peers in `apps/api`; typed import probes for `.` and `./testing` (test tier); a CJS
  `require` smoke; **spec reconciliation task**: diff spec §4/§7 against the published `.d.ts` +
  README and correct the docs.
- **Definition of done:** `pnpm typecheck` resolves both subpaths; probes compile; matrix rows
  32 verified; any spec drift corrected in the same PR.
- **References:** spec §4, §7, §8.
- **External gate:** the sibling build artifacts exist (`../nest-config/dist/index.mjs`,
  `../nest-config/dist/index.d.ts`, `../nest-config/dist/testing/index.mjs`) — the interim `file:`
  route chosen on 2026-07-17;
  the semver switch to npm `^0.1.0` is tracked for when the package publishes.

### Phase 02 · api-config-wiring (L)

- **Goal:** a booting NestJS 11 service whose own configuration is validated by the library, plus
  the read-only config surface the dashboard needs.
- **Scope (in):** `config/env.schema.ts` (six namespaces, coercion, defaults, the
  `meta({ env: 'DB_CONNECTION_STRING' })` legacy override, the deeper `nested.diagnostics` group);
  `secrets-overlay.ts` + `forRootAsync` wiring with caller-owned composition; `main.ts` recording
  validation duration; `config-tree/` (masked tree + meta), `mapping/` (path→variable table),
  `health/`; the app-level `mask.ts` with its honest-boundary note; `.env.example` matching spec
  §9; CI gains api test/build jobs.
- **Definition of done:** `pnpm --filter api dev` boots from `.env.example` values;
  `GET /config/tree` masks `auth.jwtSecret`; `GET /config/mapping` flags the legacy override row;
  a deliberately broken local env refuses to boot with the aggregated report (manual DoD check).
- **References:** spec §9, §10, §12.1; matrix 1..6, 8..11, 14 (partial), 17, 19, 33, 35 (schema side).

### Phase 03 · boot-lab (L)

- **Goal:** the fail-fast demonstration engine: real probe processes, curated scenarios, captured
  value-free reports.
- **Scope (in):** `probes/boot-probe.ts` + `probes/scenarios.ts` (the eight scenarios of spec
  §11.2); the `boot-lab/` module (registry endpoint, spawn runner with explicit env, hard timeout,
  single-flight concurrency, ring-buffer run store, feature flag); scenario e2e specs including the
  planted-secret absence assertion and the `onValidationError` capture.
- **Definition of done:** every scenario runs via `POST /boot-lab/run` returning the expected exit
  code and issue codes; the `secret-never-echoed` run proves the planted value absent from the
  captured output; probes never inherit the parent env.
- **References:** spec §11, §12.4, §15, §18; matrix 20..29, 34, 4 (valid-scenario defaults), 9.

### Phase 04 · access-composition (M)

- **Goal:** the typed-access, immutability, DI-token, and module-scoping surface.
- **Scope (in):** `access/` (get/has/getAll/mutate endpoints), the compile-time inference probe
  (`@ts-expect-error` on an invalid path), `downstream/` (BYMAX_CONFIG factory wiring in the
  sibling-library pattern), `scoped/` (`forRoot`, `isGlobal: false`, plus the negative e2e proving
  outside-injection fails), `strict-demo/` metadata endpoint.
- **Definition of done:** all endpoints return typed shapes; the mutation probe returns the caught
  `TypeError`; the scoping negative test passes; `downstream/options` shows config-derived options.
- **References:** spec §10.2, §12.2, §12.3; matrix 7, 12, 13, 15, 16, 18, 26 (metadata), 27, 35.

### Phase 05 · web-dashboard (L)

- **Goal:** the Next.js 16 dashboard, visually identical to the sibling examples, covering all six
  pages.
- **Scope (in):** `apps/web` skeleton with the design system copied verbatim from
  `nest-auth-example` (the canonical UI reference: `globals.css`, `tailwind.config.ts`,
  `components.json`, `postcss.config.mjs`, the entire `components/ui/**` set, forced dark, Geist,
  shell with topbar + grouped sidebar, wordmark `nest-config-example`); typed `lib/api-client.ts`;
  pages: Overview, Boot Lab, Mapping Explorer, Access Playground, Strict Mode, Testing Cookbook;
  CI gains web build/test jobs.
- **Definition of done:** `pnpm --filter web build` green; every page renders live data from the
  API; a Boot Lab run round-trips from the browser; screenshot chrome is indistinguishable from
  `nest-auth-example`.
- **References:** spec §13, §14; UI for matrix rows listed per page.

### Phase 06 · testing-hardening (XL)

- **Goal:** the consolidated library-grade quality bar.
- **Scope (in):** API unit suite to 100/100/100/100 (services, controllers, pipes, mask, runner
  with mocked spawn seams) with `createTestConfig` used throughout (matrix 30); the
  `configTestingModule` specs (matrix 31); full-route e2e incl. DTO reject paths; web unit to 100%
  on `lib/**` + `components/**` (vendored ui excluded); Playwright journeys; Stryker api
  `break: 100`, web lib tier ≥ 90, with the equivalent-mutant protocol; CI jobs for coverage,
  e2e, mutation (mutation as a manually-triggered/nightly job, not per PR).
- **Definition of done:** all thresholds met with zero skips/ignores; CI green on the full matrix
  of jobs.
- **References:** spec §16; matrix 23, 30, 31, 12, 13 (type probes) plus cross-cutting.

### Phase 07 · docs-readme-audit (M)

- **Goal:** polished public-facing docs and a CI-enforceable proof of total surface coverage.
- **Scope (in):** root README (badges, quick start with zero-infra emphasis, endpoints table,
  coverage-matrix summary, ASCII architecture, sibling house style); `scripts/audit-library-exports.mjs`
  - `.audit-ignore.json` parsing the published `.d.ts` of both subpaths and word-boundary-searching
    `apps/`; CHANGELOG 0.1.0; flip every matrix row to its verified state; design-system acceptance
    check.
- **Definition of done:** `pnpm audit:exports` exits 0; README renders with working links; matrix
  fully verified; the repo is ready to flip public (all public-gated workflows will activate on
  the visibility change, no edits needed).
- **References:** spec §7, §20, §21.

---

## 6. Update protocol

When any phase or task changes state:

1. Update the task's block + the Task index row in its `docs/tasks/phase-NN-*.md`, tick acceptance
   boxes, bump the file-header Progress counter, append the Completion log line.
2. Update this file's §1 dashboard row (Status, Progress, Last updated) and recompute the overall
   progress line (phases + tasks).
3. Set **Active phase** and **Blockers** in §1; an externally gated phase shows ⛔ with the exact
   failing check (the sibling build-artifact test, e.g. `test -f ../nest-config/dist/index.mjs`),
   never a vague note.
4. Mirror the row in `docs/tasks/README.md` (this file remains canonical).
5. Commit `docs(plan): update P<N> status to <emoji>` (Conventional, English, no attribution
   trailers).
6. Never mark a phase ✅ with failing verification, skipped DoD items, or an unmerged phase PR;
   use 🟡 with an inline note instead.
7. Changing the phase decomposition itself requires updating §1, §2, §3, and §5 in the same edit.
