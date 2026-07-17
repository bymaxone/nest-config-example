# nest-config-example: Technical Specification

> The canonical reference application for **`@bymax-one/nest-config`**, the typed, fail-fast
> environment configuration package for NestJS 11 (Zod 4 schemas, one validation pass at bootstrap,
> aggregated value-free error reports, deep-frozen typed config through DI). A NestJS API plus a
> Next.js dashboard that exercises **every** public feature of the library in a runnable, realistic
> scenario, and makes the invisible parts (boot-time validation, name mapping, immutability, strict
> mode, the testing subpath) tangible on screen.
>
> Maintained by **Bymax One** · MIT · Part of the `@bymax-one/*` reference-app family
> (`nest-auth-example`, `nest-logger-example`, `nest-cache-example`, ...).

---

> 📄 **About this document.** This is the authoritative, forward-looking technical blueprint for
> `nest-config-example`, authored **before implementation**. It is the source that
> `DEVELOPMENT_PLAN.md` and the per-phase `docs/tasks/phase-NN-*.md` files derive from. It describes
> the intended end-state so that planning, task scaffolding, and review all share one contract. The
> API surface it prescribes mirrors the library's own technical specification; before implementation
> begins, every symbol referenced here must be re-verified against the consumed build's shipped
> `.d.ts` declarations and README (the `file:`-linked `../nest-config` today; the npm package once
> published).

> ⚠️ **Library status.** `@bymax-one/nest-config` v0.1.0 is **complete in its own repository;
> npm publication is deferred by decision of 2026-07-17**. This example consumes the **built**
> sibling checkout through a `file:` link (see
> [§8 Library Consumption](#8--library-consumption)); no phase is blocked on publication. Any API
> drift between this spec and the shipped declaration files is reconciled in this document, never
> papered over.

---

## Table of Contents

1. [Purpose & Audience](#1--purpose--audience)
2. [Goals & Non-Goals](#2--goals--non-goals)
3. [Architecture at a Glance](#3--architecture-at-a-glance)
4. [The Library Under Test: `@bymax-one/nest-config`](#4--the-library-under-test-bymax-onenest-config)
5. [Tech Stack](#5--tech-stack)
6. [Repository Layout](#6--repository-layout)
7. [Feature Coverage Matrix](#7--feature-coverage-matrix)
8. [Library Consumption](#8--library-consumption)
9. [Configuration & Environment](#9--configuration--environment)
10. [Backend Design: `apps/api`](#10--backend-design-appsapi)
11. [The Boot Lab: demonstrating fail-fast honestly](#11--the-boot-lab-demonstrating-fail-fast-honestly)
12. [Demonstration Scenarios](#12--demonstration-scenarios)
13. [Frontend Design: `apps/web`](#13--frontend-design-appsweb)
14. [Design System](#14--design-system)
15. [Error Handling](#15--error-handling)
16. [Testing Strategy](#16--testing-strategy)
17. [Tooling & Conventions](#17--tooling--conventions)
18. [Security & Safety](#18--security--safety)
19. [What This Project Intentionally Excludes](#19--what-this-project-intentionally-excludes)
20. [References](#20--references)
21. [Document Status](#21--document-status)

---

## 1 · Purpose & Audience

`nest-config-example` exists to do three things, in order of importance:

1. **Demonstrate every public feature** of `@bymax-one/nest-config` in one runnable, realistic
   application: not isolated snippets, but a coherent service whose configuration genuinely spans
   six namespaces, uses coercion, defaults, legacy name overrides, strict mode, and the testing
   subpath, each earning its place.
2. **Make the invisible visible.** The library's most important behavior happens **before the
   application exists**: a misconfigured process refuses to boot and prints one aggregated,
   value-free report. A README cannot show a process that never started. The Boot Lab (§11) runs
   real, short-lived probe processes against curated broken environments and streams their exit
   codes and captured reports to the dashboard, so a reader _sees_ fail-fast happen.
3. **Serve as the canonical integration reference** for any project adopting the library: the
   copy-paste-grade `defineEnv` schema, the `forRoot`/`forRootAsync` wiring, the pattern of feeding
   sibling `@bymax-one/*` libraries from `ConfigService` factories, and the test recipes built on
   `@bymax-one/nest-config/testing`.

It doubles as the library's **dogfooding harness**: building the example against the published API
surfaces ergonomics and gaps a unit-test suite cannot.

**Audience:** backend engineers evaluating or adopting the library; reviewers auditing the
library's API; and AI agents executing the phased plan in `DEVELOPMENT_PLAN.md`.

---

## 2 · Goals & Non-Goals

### Goals

- **G1: Total surface coverage.** Every export of `@bymax-one/nest-config` (both subpaths, `.` and
  `./testing`) is demonstrated and tracked in the [Feature Coverage Matrix](#7--feature-coverage-matrix).
- **G2: Honest semantics.** No demo misrepresents the library. Boot-time failure is demonstrated
  with real processes that really exit (§11), not with a simulated error page. The two-level
  path-inference boundary, the single-source composition rule, and the "the report never echoes
  values" guarantee are each demonstrated as they truly behave.
- **G3: Production-grade wiring.** The `env.schema.ts`, the module registration, the pattern of
  wiring downstream modules from `ConfigService`, and the graceful failure path are written the way
  a real service should write them.
- **G4: One visual product.** The dashboard is visually indistinguishable from the other Bymax
  example apps: same design system (§14), same shell, same brand.
- **G5: Zero infrastructure.** This library needs no external service. The example runs with **no
  Docker at all**: `pnpm install && pnpm dev` is the entire setup. Realistic `DATABASE_URL` and
  `REDIS_URL` values are validated but never dialed.
- **G6: Authoritative documentation.** This spec, a phased plan, per-phase task files, a polished
  README, and JSDoc-rich code that reads like a tutorial.

### Non-Goals

- **NG1: Not a production deployment template.** Local dev reference only.
- **NG2: No authentication.** Out of scope; that is `@bymax-one/nest-auth`'s job. The dashboard is
  open on localhost.
- **NG3: No database, no Redis, no queue.** Connection strings are configuration facts to validate,
  not services to operate. Demo consumers render resolved config; they do not open sockets.
- **NG4: Not a Zod tutorial.** It assumes Zod basics; it teaches the **library's** contract over
  Zod (mapping, aggregation, freezing, typing, testing).

---

## 3 · Architecture at a Glance

```
┌────────────────────────────────────────────────────────────────────────────┐
│                          Browser (localhost:3000)                          │
│ Next.js 16 dashboard · React 19 · Tailwind v4 · shadcn new-york · dark     │
│                                                                            │
│   TanStack Query ──HTTP──▶  (lib/api-client.ts, typed fetch wrapper)       │
│   Pages: Overview · Boot Lab · Mapping Explorer · Access Playground ·      │
│          Strict Mode · Testing Cookbook                                    │
└───────────────────────────────┬────────────────────────────────────────────┘
                                │ REST (JSON)
                                ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                        NestJS API (localhost:3001)                          │
│                                                                            │
│  BymaxConfigModule.forRootAsync({ schema, source, onValidationError })     │
│        │ boots once · validates once · deep-freezes · registers tokens     │
│        ▼                                                                    │
│  ConfigService<AppConfig> ──▶ config-tree · mapping · access · has/getAll  │
│  BYMAX_CONFIG (Symbol) ────▶ downstream-module factory wiring demo         │
│                                                                            │
│  Feature modules: config-tree · mapping · access · strict-demo ·           │
│                   boot-lab (spawns probe processes) · testing-cookbook ·   │
│                   health                                                    │
└───────────────────────────────┬────────────────────────────────────────────┘
                                │ child_process (short-lived, controlled env)
                                ▼
┌────────────────────────────────────────────────────────────────────────────┐
│  Boot probes (probes/boot-probe.ts): a minimal Nest bootstrap compiled     │
│  once, launched per scenario with a curated env record. Exits 0 (valid)    │
│  or exits non-zero printing the aggregated BymaxConfigValidationError      │
│  report. The API captures { exitCode, stderr, durationMs } for the UI.     │
└────────────────────────────────────────────────────────────────────────────┘
```

**Three planes, one library:**

- **Steady-state plane**: the API's own configuration is validated once at boot through the library
  and served read-only to the dashboard (tree, mapping, access, immutability).
- **Failure plane**: the Boot Lab spawns real probe processes against broken environments and
  captures the library's genuine fail-fast behavior.
- **Test plane**: the `./testing` subpath is exercised by the example's own suites and rendered as
  a cookbook, proving the production pipeline and the test pipeline are the same code path.

---

## 4 · The Library Under Test: `@bymax-one/nest-config`

| Property         | Value                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------ |
| Package          | `@bymax-one/nest-config`                                                                   |
| Version targeted | `0.1.0` via the built sibling `file:` link (**npm publication deferred**, see §8.1)        |
| Module type      | ESM (`"type": "module"`), dual ESM + CJS build (tsup)                                      |
| Subpaths         | `.` (server: module + service + helpers) · `./testing` (test utilities)                    |
| Runtime deps     | **none** (`dependencies: {}`)                                                              |
| Peer deps        | `@nestjs/common ^11`, `@nestjs/core ^11`, `reflect-metadata ^0.2`, `zod ^4` (all required) |
| Node             | `>= 24`                                                                                    |
| License          | MIT                                                                                        |

### 4.1 Public API inventory (server subpath `.`)

The example must touch every row of this inventory; §7 maps each to where it is demonstrated.

**Schema & helpers**

- `defineEnv(shape)`: typed factory over `z.object(...)` establishing the two-level convention
  (top-level namespaces, environment-derived leaves); returns the schema augmented with an `infer`
  phantom property for `type AppConfig = typeof envSchema.infer`.
- Source mapping rule: `SCREAMING_SNAKE_CASE` of the joined path (`database.url` reads
  `DATABASE_URL`); per-leaf override via `.meta({ env: 'LEGACY_NAME' })`.
- Coercion convention: leaves use `z.coerce.number()` / `z.coerce.boolean()` etc. because sources
  are string-shaped; defaults via `.default(...)`.

**Module & registration**

- `BymaxConfigModule.forRoot(options)`: synchronous registration (static schema import).
- `BymaxConfigModule.forRootAsync(options)`: async registration via `useFactory` + `inject`
  (source composition, e.g. a secrets overlay spread over `process.env`).
- `BymaxConfigModuleOptions`: `schema` (required), `source?` (defaults to `process.env`,
  injectable), `onValidationError?` (observability hook, cannot suppress the failure), `strict?`
  (defaults to `false`).
- `isGlobal` extra: defaults to `true`; can be disabled to scope configuration to a submodule.

**Accessor**

- `ConfigService<T>`: `get(path)` with compile-time dot-path inference (two-level
  `namespace.leaf`), `getAll()` returning the deep-frozen root, `has(path)`.

**DI tokens (Symbols)**

- `BYMAX_CONFIG`: the deep-frozen validated config object (for factory-style wiring of other
  dynamic modules).
- `BYMAX_CONFIG_OPTIONS`: the resolved module options.

**Errors & codes**

- `BymaxConfigValidationError` (`code: 'BYMAX_CONFIG_VALIDATION'`, `issues: ConfigIssue[]`).
- `ConfigIssue`: `{ path, variable, code, message }` (value-free by contract).
- Issue codes: `BYMAX_CONFIG_MISSING`, `BYMAX_CONFIG_INVALID`, `BYMAX_CONFIG_UNKNOWN_KEY`
  (strict mode only).

**Guarantees under demonstration**

- Validation runs exactly once, at bootstrap, before any consumer provider is instantiated.
- On failure the process does not bind a port; the aggregated report lists every violation in one
  pass; **raw values never appear in the report** (names, paths, constraint descriptions only).
- The validated object is deep-frozen before entering the DI container.
- `get` never throws for declared paths after a successful boot.

### 4.2 Public API inventory (testing subpath `./testing`)

- `createTestConfig(schema, overrides?)`: synthesizes a complete valid source from the schema
  (defaults honored, deterministic placeholders elsewhere, format and length constraints
  respected), applies overrides, then runs the exact production pipeline (validate + freeze).
- `configTestingModule(schema, overrides?)`: a ready-to-import module for `Test.createTestingModule`
  graphs.
- Runner-agnostic (no Jest dependency), though this repo's standard is Jest.

### 4.3 Known boundaries (demonstrated, not hidden)

| Boundary                                    | How the example shows it honestly                                                                                                                                                |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Two-level path inference (`namespace.leaf`) | A deliberately deeper `nested.diagnostics.level` group validates fine but is accessed through `getAll()` typing, with an inline note that `get()` inference stops at two levels. |
| Single source record, no precedence engine  | The `forRootAsync` demo composes `{ ...process.env, ...overlay }` explicitly and documents that precedence is the caller's spread order.                                         |
| String-shaped sources only                  | The Boot Lab includes a scenario feeding a structured value the wrong way, showing the constraint and the correct serialization.                                                 |
| Boot-time cost is schema-proportional       | The health endpoint reports the measured validation duration captured at boot.                                                                                                   |

---

## 5 · Tech Stack

| Layer               | Technology                              | Version   | Why                                                      |
| ------------------- | --------------------------------------- | --------- | -------------------------------------------------------- |
| Config library      | `@bymax-one/nest-config`                | `^0.1.0`  | the subject under demonstration                          |
| API runtime         | NestJS                                  | `^11`     | the library's target framework                           |
| Node                | Node.js                                 | `>= 24`   | library engine requirement                               |
| Schema              | `zod`                                   | `^4`      | peer of the library; also DTO validation                 |
| Frontend            | Next.js (App Router)                    | `^16`     | matches sibling examples                                 |
| UI runtime          | React                                   | `^19`     |                                                          |
| Styling             | Tailwind CSS                            | `^4`      | design-system tokens                                     |
| Components          | shadcn/ui (`new-york`) + `lucide-react` | latest    | brand component recipes                                  |
| Fonts               | `geist` (Sans + Mono)                   | `^1`      | design-system typography                                 |
| Data fetching (web) | TanStack Query                          | `^5`      | server-state cache + revalidation                        |
| Toasts (web)        | `sonner`                                | latest    | glass toaster                                            |
| Package manager     | pnpm (workspaces)                       | `>= 10.8` | matches all Bymax repos                                  |
| Language            | TypeScript (strict)                     | `^5.9`    | `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess` |
| Lint/format         | ESLint 9 (flat) + Prettier              | `^9`/`^3` | shared Bymax config                                      |
| Git hooks           | Husky + commitlint + lint-staged        | latest    | Conventional Commits, enforced locally                   |
| API tests           | Jest + `@nestjs/testing` + `supertest`  | `^30`     | unit + e2e, including boot-failure harnesses             |
| Web tests           | Vitest + Testing Library + Playwright   | latest    | unit + journey smoke                                     |

**No Docker.** The library touches no external service; the example deliberately proves the
zero-infrastructure story (spec G5).

---

## 6 · Repository Layout

A pnpm monorepo. The library is consumed as an **external package** (never a workspace member) so
the example validates the published API exactly as a real consumer would.

```
nest-config-example/
├── apps/
│   ├── api/                                  # NestJS application
│   │   ├── src/
│   │   │   ├── main.ts                        # bootstrap; records validation duration; shutdown hooks
│   │   │   ├── app.module.ts                  # BymaxConfigModule.forRootAsync + feature modules
│   │   │   ├── config/
│   │   │   │   ├── env.schema.ts              # defineEnv: 6 namespaces, coercion, defaults, meta override
│   │   │   │   └── secrets-overlay.ts         # optional overlay record (composition demo)
│   │   │   ├── common/
│   │   │   │   ├── zod-validation.pipe.ts     # request DTO validation (Zod)
│   │   │   │   └── mask.ts                    # display-side secret masking (app policy, not lib)
│   │   │   ├── config-tree/                   # GET /config/tree · /config/meta (validation stats)
│   │   │   ├── mapping/                       # GET /config/mapping (path -> variable table)
│   │   │   ├── access/                        # get/has/getAll/immutability endpoints
│   │   │   ├── downstream/                    # fake sibling module wired from BYMAX_CONFIG factory
│   │   │   ├── scoped/                        # isGlobal:false submodule demo (forRoot, own schema)
│   │   │   ├── strict-demo/                   # strict-mode scenario metadata for the UI
│   │   │   ├── boot-lab/                      # scenario registry + probe runner + report capture
│   │   │   ├── testing-cookbook/              # serves cookbook content backed by real specs
│   │   │   └── health/                        # GET /health (uptime, validation duration, node info)
│   │   ├── probes/
│   │   │   ├── boot-probe.ts                  # minimal Nest bootstrap used by the Boot Lab
│   │   │   └── scenarios.ts                   # curated schema + env records per scenario
│   │   ├── test/
│   │   │   ├── *.e2e-spec.ts                  # supertest suites incl. module-compilation harness
│   │   │   └── helpers/
│   │   ├── .env.example
│   │   ├── nest-cli.json · tsconfig*.json · jest.config.cjs
│   │   └── package.json
│   └── web/                                   # Next.js 16 dashboard
│       ├── app/
│       │   ├── layout.tsx · providers.tsx · globals.css · page.tsx (Overview)
│       │   ├── boot-lab/page.tsx              # scenario runner + captured report viewer
│       │   ├── mapping/page.tsx               # path -> env var explorer (incl. legacy overrides)
│       │   ├── access/page.tsx                # get/has/getAll playground + immutability probe
│       │   ├── strict/page.tsx                # strict-mode demo
│       │   └── testing/page.tsx               # testing-subpath cookbook
│       ├── components/{layout,config,ui}/
│       ├── lib/{api-client.ts,utils.ts}
│       ├── tailwind.config.ts · components.json · postcss.config.mjs
│       └── package.json
├── docs/
│   ├── TECHNICAL_SPECIFICATION.md             # this file (authoritative blueprint)
│   ├── DEVELOPMENT_PLAN.md                    # phased roadmap (derived from this spec)
│   ├── design_system.html                     # shared Bymax UI source of truth
│   └── tasks/                                 # per-phase task files + README index
├── .github/workflows/                          # ci.yml (day one) · codeql.yml · scorecard.yml (public-gated)
├── pnpm-workspace.yaml                        # packages: ['apps/*']
├── package.json · tsconfig.base.json · eslint.config.mjs · .prettierrc.mjs
├── commitlint.config.mjs · lint-staged.config.mjs · renovate.json
├── .husky/ · .nvmrc (24) · .npmrc · .editorconfig · .gitmessage
├── README.md · CHANGELOG.md · LICENSE · CONTRIBUTING.md · CLAUDE.md · AGENTS.md
```

---

## 7 · Feature Coverage Matrix

The spine of the project. **Every** public export and every documented guarantee is demonstrated
and tracked here; the `DEVELOPMENT_PLAN.md` phases and the README "What's inside" reference these
rows. Status legend: ✅ planned-covered · ⛔ intentionally not exercised (with reason).

| #   | Library surface / guarantee                                                  | Demonstrated by                                                                                                  | Status |
| --- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | `defineEnv(shape)` two-level namespaces                                      | `config/env.schema.ts` (6 namespaces)                                                                            | ✅     |
| 2   | `typeof envSchema.infer` type extraction                                     | `AppConfig` type used across the API                                                                             | ✅     |
| 3   | Coercion convention (`z.coerce.number/boolean`)                              | `server.port`, `features.*` leaves; Access page renders runtime types                                            | ✅     |
| 4   | Defaults (`.default(...)`)                                                   | `server.env`, `log.level`; Boot Lab "valid" scenario omits them                                                  | ✅     |
| 5   | Deterministic mapping `namespace.leaf` → `NAMESPACE_LEAF`                    | Mapping Explorer endpoint + page                                                                                 | ✅     |
| 6   | `.meta({ env })` legacy-name override                                        | `database.url` reads `DB_CONNECTION_STRING`; highlighted row in Mapping Explorer                                 | ✅     |
| 7   | `BymaxConfigModule.forRoot` (sync)                                           | `scoped/` submodule with its own small schema                                                                    | ✅     |
| 8   | `BymaxConfigModule.forRootAsync` (`useFactory` + `inject`)                   | `app.module.ts` primary wiring with secrets-overlay composition                                                  | ✅     |
| 9   | `source` injectable (defaults to `process.env`)                              | overlay composition (§12.2) + Boot Lab scenarios (curated records)                                               | ✅     |
| 10  | Single-source composition (`{ ...a, ...b }`, caller-owned)                   | `secrets-overlay.ts` + inline note; no precedence engine claimed                                                 | ✅     |
| 11  | `isGlobal: true` default                                                     | feature modules inject `ConfigService` without importing the module                                              | ✅     |
| 12  | `isGlobal: false` scoping                                                    | `scoped/` submodule: injection outside it fails, proven by an e2e assertion                                      | ✅     |
| 13  | `ConfigService.get` dot-path inference (string/number/enum)                  | `access/` endpoints; compile-time probe with `@ts-expect-error` for a bad path                                   | ✅     |
| 14  | `ConfigService.getAll()` frozen root                                         | Access page tree view; immutability probe                                                                        | ✅     |
| 15  | `ConfigService.has(path)`                                                    | Access page; optional-leaf demo                                                                                  | ✅     |
| 16  | `BYMAX_CONFIG` token (factory wiring)                                        | `downstream/` module receives options built from the frozen config                                               | ✅     |
| 17  | `BYMAX_CONFIG_OPTIONS` token                                                 | `config-tree/` meta endpoint reports resolved options (schema name, strict flag)                                 | ✅     |
| 18  | Deep-freeze immutability                                                     | mutation attempt endpoint returns the thrown `TypeError` proof                                                   | ✅     |
| 19  | Validation runs once, at bootstrap                                           | health endpoint exposes boot-recorded validation duration + a counter proving no revalidation per request        | ✅     |
| 20  | Fail-fast: process never binds a port on invalid env                         | Boot Lab probes: non-zero exit before any listen                                                                 | ✅     |
| 21  | Aggregated report (all violations, one pass)                                 | Boot Lab "three broken variables" scenario shows 3 issues in one report                                          | ✅     |
| 22  | **Values never echoed** in the report                                        | Boot Lab secret-bearing scenario: the report is scanned to prove the planted value is absent                     | ✅     |
| 23  | `BymaxConfigValidationError` shape (`code`, `issues`)                        | module-compilation e2e harness asserts the structured error                                                      | ✅     |
| 24  | Issue code `BYMAX_CONFIG_MISSING`                                            | Boot Lab scenario `missing-required`                                                                             | ✅     |
| 25  | Issue code `BYMAX_CONFIG_INVALID`                                            | Boot Lab scenario `invalid-values`                                                                               | ✅     |
| 26  | Issue code `BYMAX_CONFIG_UNKNOWN_KEY` (strict)                               | Boot Lab scenario `strict-unknown` + Strict page                                                                 | ✅     |
| 27  | `strict: false` default (unknown keys tolerated)                             | Strict page contrast run                                                                                         | ✅     |
| 28  | `onValidationError` hook (observability, non-suppressing)                    | probe scenario wires the hook to stderr JSON; capture shows hook output AND the failure still killed the process | ✅     |
| 29  | Report lists resolved variable names (post-`meta` override)                  | `legacy-mapping` scenario: report says `DB_CONNECTION_STRING`, not `DATABASE_URL`                                | ✅     |
| 30  | `./testing` `createTestConfig` (overrides, constraint-honoring placeholders) | api unit suites build configs for every service; cookbook page renders the recipes                               | ✅     |
| 31  | `./testing` `configTestingModule`                                            | e2e-style `Test.createTestingModule` specs                                                                       | ✅     |
| 32  | Dual ESM + CJS resolution of both subpaths                                   | typed import probes + a CJS `require` smoke in the test tier                                                     | ✅     |
| 33  | Two-level inference boundary (deeper nesting)                                | `nested.diagnostics.*` group accessed via `getAll()`, documented inline                                          | ✅     |
| 34  | String-shaped source constraint                                              | Boot Lab scenario feeding a non-serialized structure the wrong way, then the right way                           | ✅     |
| 35  | Feeding sibling `@bymax-one/*` libs from config                              | `downstream/` module mimics the sibling `forRootAsync` factory pattern with `ConfigService` inject               | ✅     |

> The matrix is re-verified against the **published** package's declaration files during the
> library-consumption phase; rows are corrected there if the shipped surface differs.

---

## 8 · Library Consumption

### 8.1 The external precondition

`@bymax-one/nest-config` is developed in its own repository and **has not been published**.
**Decision (2026-07-17): npm publication is deferred and the interim route below is the operative
consumption path for this example.** The consumption contract:

1. **Operative gate:** the phase that first declares the dependency requires the **built** sibling
   checkout: `../nest-config/dist/index.mjs`, `../nest-config/dist/index.d.ts`, and
   `../nest-config/dist/testing/index.mjs` exist (rebuild with `pnpm --dir ../nest-config build`).
   Agents must verify these files, never assume.
2. **Interim route (operative):** `apps/api` declares a `file:` link to the built sibling checkout
   (`file:../../../nest-config`), exactly as `nest-cache-example` did before its library shipped.
   The link must resolve through the built `dist/` + `exports` map (never the library's `src/`).
3. **Published range (deferred follow-up):** when the package publishes, the dependency switches
   to `"@bymax-one/nest-config": "^0.1.0"` — a tracked task, not an afterthought. Until then,
   `npm view @bymax-one/nest-config version` is expected to fail and blocks nothing.

### 8.2 Where each subpath lives

| Subpath     | Consumer                    | Notes                                                                                                                                                                  |
| ----------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.`         | `apps/api` (runtime)        | module, `ConfigService`, `defineEnv`, tokens, errors                                                                                                                   |
| `./testing` | `apps/api` (test tier only) | `createTestConfig`, `configTestingModule`; never imported by runtime code                                                                                              |
| any         | `apps/web`                  | **none**: the dashboard consumes the API over HTTP only. The library is server-side; keeping it out of the web bundle is itself the honest demonstration of its scope. |

### 8.3 Peers

`apps/api` declares the library's required peers as real dependencies so they resolve to a single
copy: `@nestjs/common ^11`, `@nestjs/core ^11`, `reflect-metadata ^0.2`, `zod ^4`.

---

## 9 · Configuration & Environment

The example's own environment is the primary demonstration corpus. `apps/api/.env.example`
documents every variable with its mapped path:

| Variable                  | Path                    | Type / constraint                           | Default       |
| ------------------------- | ----------------------- | ------------------------------------------- | ------------- |
| `SERVER_PORT`             | `server.port`           | int, 1..65535 (coerced)                     | `3001`        |
| `SERVER_ENV`              | `server.env`            | enum `development test production`          | `development` |
| `DB_CONNECTION_STRING`    | `database.url`          | url (**legacy name via `.meta({ env })`**)  | required      |
| `DATABASE_POOL_MAX`       | `database.poolMax`      | int, positive (coerced)                     | `10`          |
| `REDIS_URL`               | `redis.url`             | url                                         | required      |
| `AUTH_JWT_SECRET`         | `auth.jwtSecret`        | string, min 32 (a **secret**: masked in UI) | required      |
| `AUTH_ACCESS_TTL_SECONDS` | `auth.accessTtlSeconds` | int, positive (coerced)                     | `900`         |
| `MAIL_FROM`               | `mail.from`             | email                                       | required      |
| `MAIL_REPLY_TO`           | `mail.replyTo`          | email, optional                             | none          |
| `FEATURES_BOOT_LAB`       | `features.bootLab`      | boolean (coerced)                           | `true`        |
| `FEATURES_STRICT_DEMO`    | `features.strictDemo`   | boolean (coerced)                           | `true`        |
| `LOG_LEVEL`               | `log.level`             | enum `trace debug info warn error`          | `info`        |

Web: `NEXT_PUBLIC_API_URL` only.

**Masking policy (honest distinction).** The library's guarantee is that **error reports** never
contain values. Displaying the _valid, running_ configuration is the application's choice; the
dashboard masks leaves the app marks as secrets (`auth.jwtSecret`) via its own `mask.ts`. The UI
carries a note making this boundary explicit so readers do not attribute app-level masking to the
library.

---

## 10 · Backend Design: `apps/api`

### 10.1 Wiring (the copy-paste reference)

`app.module.ts` registers the library once, asynchronously, composing an optional overlay:

- `BymaxConfigModule.forRootAsync({ useFactory: () => ({ schema: envSchema, source: buildSource(), onValidationError: logIssueSummary }) })`
- `buildSource()` returns `{ ...process.env, ...secretsOverlay() }`, demonstrating caller-owned
  precedence (§4.3).
- `main.ts` measures the time between process start and module init and hands it to `health/`.

### 10.2 Feature modules and REST surface

| Module              | Routes                                                                                                                      | Demonstrates (matrix)              |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `config-tree/`      | `GET /config/tree` (masked), `GET /config/meta` (strict flag, namespaces, leaf count, validation duration)                  | 14, 17, 19                         |
| `mapping/`          | `GET /config/mapping` (path, variable, coerced type, default, override flag)                                                | 5, 6, 29                           |
| `access/`           | `GET /access/get?path=`, `GET /access/has?path=`, `GET /access/all`, `POST /access/mutate` (returns the caught `TypeError`) | 13, 14, 15, 18                     |
| `downstream/`       | `GET /downstream/options` (options a sibling lib would receive)                                                             | 16, 35                             |
| `scoped/`           | `GET /scoped/info` (+ an e2e proving outside-injection fails)                                                               | 7, 12                              |
| `strict-demo/`      | `GET /strict/scenarios` (metadata consumed by the Strict page)                                                              | 26, 27                             |
| `boot-lab/`         | `GET /boot-lab/scenarios`, `POST /boot-lab/run` (spawn + capture), `GET /boot-lab/runs/:id`                                 | 20, 21, 22, 24, 25, 26, 28, 29, 34 |
| `testing-cookbook/` | `GET /cookbook/recipes` (sourced from the real spec files)                                                                  | 30, 31                             |
| `health/`           | `GET /health`                                                                                                               | 19                                 |

Controllers are documented with JSDoc; DTOs are Zod (no class-validator, no Swagger, matching the
sibling convention).

---

## 11 · The Boot Lab: demonstrating fail-fast honestly

The library's headline behavior is a process that **refuses to exist**. Three dishonest shortcuts
are rejected up front: throwing an exception inside the running app and calling it "boot failure";
re-running Zod ad hoc and formatting a fake report; screenshotting a terminal. The Boot Lab does
the real thing:

1. **Probe binary.** `probes/boot-probe.ts` is a minimal Nest bootstrap (no HTTP listener needed
   beyond proving none is bound) that registers `BymaxConfigModule.forRoot({ schema, source, strict, onValidationError })`
   for a **scenario schema**, then exits 0 after `NestFactory.create` resolves. It is compiled with
   the app and executed via `node` as a **short-lived child process** with a fully controlled
   `env` (never inheriting the parent's secrets: `env` is passed explicitly).
2. **Scenario registry.** `probes/scenarios.ts` curates the cases: `valid`,
   `missing-required` (→ `BYMAX_CONFIG_MISSING`), `invalid-values` (three violations at once, →
   `BYMAX_CONFIG_INVALID`, aggregation proof), `strict-unknown` (strict mode, →
   `BYMAX_CONFIG_UNKNOWN_KEY`), `legacy-mapping` (report names `DB_CONNECTION_STRING`),
   `secret-never-echoed` (a recognizable planted secret value; the captured report is searched and
   must NOT contain it), `hook-observability` (`onValidationError` writes a JSON line; both the
   hook output and the non-zero exit are captured), `structured-source` (the string-shape
   constraint, wrong way then right way).
3. **Runner.** `boot-lab/` spawns the probe with a per-scenario env, enforces a hard timeout,
   captures `{ exitCode, stdout, stderr, durationMs }`, extracts the aggregated report, and stores
   the run in a bounded in-memory ring buffer. Concurrency is capped (one probe at a time) and the
   feature can be disabled via `features.bootLab`.
4. **Assertions in CI.** The same scenarios run as e2e specs (spawn-based) plus a faster
   module-compilation harness (`Test.createTestingModule(...).compile()` rejecting with
   `BymaxConfigValidationError`), so the demonstration is continuously proven, not just rendered.

Security posture: scenarios are **statically defined**; the endpoint accepts a scenario id, never
user-supplied schemas, env records, or code (§18).

---

## 12 · Demonstration Scenarios

### 12.1 Steady state (the app's own config)

Boot the API with `.env` derived from `.env.example`: the Overview page renders the frozen tree
(secrets masked by app policy), the namespaces, leaf counts, strict flag, and the measured
validation duration. Restarting with `LOG_LEVEL=verbose` fails the boot: the operator experiences
the report first-hand before ever opening the Boot Lab.

### 12.2 Composition and downstream wiring

`secrets-overlay.ts` simulates a secrets-manager materialization: an in-process record spread over
`process.env` inside `forRootAsync`. The `downstream/` module then shows the family pattern: a
sibling-style dynamic module receiving `{ url, namespace }` built from `ConfigService` in its
factory, proving the "libraries never read the environment" contract end to end.

### 12.3 Typed access and immutability

The Access page runs `get` against every leaf (rendering value + inferred runtime type), `has`
against an optional leaf present and absent, `getAll` as a tree, and the mutation probe, which
displays the thrown `TypeError` message verbatim. A compile-time probe file pins the inference
contract with `@ts-expect-error` on an invalid path so the type-level behavior is CI-enforced.

### 12.4 Failure catalog

Every issue code is triggered through the Boot Lab (§11), each scenario annotated with what to
look for: one line per issue, resolved variable names, no values, non-zero exit, no port bound.

### 12.5 Testing cookbook

The cookbook page renders the repo's **actual spec files** for: building a service test with
`createTestConfig` overrides; wiring `configTestingModule` into a `TestingModule`; asserting a
validation failure with the module-compilation harness. The page links each recipe to the file so
readers copy proven code, not prose.

---

## 13 · Frontend Design: `apps/web`

| Page              | Route       | Content                                                                                                                                                                                                        |
| ----------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overview          | `/`         | health strip (API status, validation duration, namespaces, leaf count, strict flag), masked config tree, environment table                                                                                     |
| Boot Lab          | `/boot-lab` | scenario cards (expected codes as badges), Run action, live result panel: exit code, duration, captured report rendered verbatim in a terminal-styled block, "value absent" proof chip for the secret scenario |
| Mapping Explorer  | `/mapping`  | table of path → variable → type → default → override flag; legacy-override rows highlighted; copy-as-`.env` action                                                                                             |
| Access Playground | `/access`   | path picker (from `/config/mapping`), `get`/`has` runners with inferred-type chips, `getAll` tree, the immutability probe with the caught `TypeError`                                                          |
| Strict Mode       | `/strict`   | side-by-side run of the same env with `strict: false` vs `strict: true` (via Boot Lab scenarios), unknown-key issue highlighted                                                                                |
| Testing Cookbook  | `/testing`  | the three recipes rendered from source with file links                                                                                                                                                         |

Frontend consumes the API only (no library import, §8.2). TanStack Query for data; no WebSocket
(nothing in this library is push-shaped; polling the Boot Lab run endpoint is sufficient and
honest).

---

## 14 · Design System

`apps/web` reuses the shared Bymax design system **verbatim**: [`design_system.html`](design_system.html)
is the source of truth (tokens, Geist typography, forced dark theme, glass surfaces, orange accent,
shadcn `new-york` recipes, 64px topbar + 250px grouped sidebar shell). `globals.css`,
`tailwind.config.ts`, `components.json`, `postcss.config.mjs`, and the entire `components/ui/**`
shadcn set are copied byte-identical from `nest-auth-example`'s `apps/web` (this project's
canonical UI reference). Acceptance: a screenshot of this dashboard beside `nest-auth-example`
differs only in brand wordmark, nav labels, and page content.

---

## 15 · Error Handling

- **Library errors**: `BymaxConfigValidationError` only exists at boot (or inside probes/tests).
  The API never converts it into an HTTP error because a process that would carry it never serves
  requests. The Boot Lab renders captured reports; e2e asserts the structured `issues`.
- **API request errors**: Zod-validated DTOs return `400` with a structured `{ error: { code, issues } }`
  body via the shared validation pipe; unknown scenario ids return `404`; a disabled Boot Lab
  returns `403` with a feature-flag message.
- **Probe failures beyond validation** (timeout, spawn error) are reported distinctly from
  validation failures so the demo never mislabels an infrastructure hiccup as a library behavior.

---

## 16 · Testing Strategy

Full library-grade bar, matching the sibling reference apps (this repo is copied as a template, so
it holds the same rigor):

| Tier         | Tool                                          | Scope / threshold                                                                                                                                            |
| ------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| API unit     | Jest                                          | every service/controller/pipe/util; **100%** on all four metrics; every `it()` carries a scenario comment; configs built with `createTestConfig` (matrix 30) |
| API e2e      | Jest + supertest                              | every route; the module-compilation failure harness (matrix 23); the spawn-based Boot Lab scenarios; the isGlobal:false negative proof (matrix 12)           |
| Type-level   | `tsc` + `@ts-expect-error` probes             | dot-path inference contract (matrix 13), subpath resolution (matrix 32)                                                                                      |
| Web unit     | Vitest + Testing Library                      | `lib/**`, `components/**` (pure logic + presentational), **100%** with vendored `components/ui/**` excluded                                                  |
| Web journeys | Playwright                                    | shell renders, Overview populated, a Boot Lab run round-trips, mapping table renders                                                                         |
| Mutation     | Stryker (api `break: 100`, web lib-tier ≥ 90) | pre-release hardening phase, not per PR                                                                                                                      |

Test execution is **sequential with bounded workers** (`maxWorkers: '50%'`, one suite at a time);
Boot Lab e2e serializes probe spawns.

---

## 17 · Tooling & Conventions

| Concern         | Convention                                                                                                                                                                                                                                                                                                       |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Package manager | `pnpm` (pinned via `packageManager`), workspaces `apps/*`                                                                                                                                                                                                                                                        |
| Runtime         | Node `>= 24` (`.nvmrc`, `engines`, CI `node-version: 24`)                                                                                                                                                                                                                                                        |
| Language        | TypeScript 5.9 strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, ESM everywhere                                                                                                                                                                                                                  |
| Lint/format     | ESLint 9 flat (typeChecked) + Prettier; zero warnings; no suppression comments                                                                                                                                                                                                                                   |
| Commits         | Conventional Commits via husky + commitlint; `.gitmessage` with scopes; **no AI-attribution trailers of any kind**                                                                                                                                                                                               |
| Branching       | one branch per phase: `git switch -c feat/phase-NN-<slug>`; one PR per phase; GitHub Copilot review requested on every PR and all findings addressed before merge                                                                                                                                                |
| CI              | `ci.yml` from the first commit (lint, typecheck, format, then tests/build as apps land). `codeql.yml` and `scorecard.yml` exist from day one but their jobs are **conditioned on the repository being public** (`if: github.event.repository.private == false`), activating automatically at the visibility flip |
| API docs        | No Swagger: JSDoc on controllers, Zod DTOs (sibling convention)                                                                                                                                                                                                                                                  |
| Comments        | English only, timeless (no plan/phase references in committed code or config)                                                                                                                                                                                                                                    |
| Sizing          | functions ≤ 50 lines, files ≤ 800; `@fileoverview` + `@layer` header per file                                                                                                                                                                                                                                    |

---

## 18 · Security & Safety

1. **No secrets in the repo.** `.env.example` carries placeholders; scenario "secrets" are
   obviously fake, recognizable strings used precisely to prove they never leak into reports.
2. **Boot Lab is a closed surface.** Scenario ids only; no user-supplied schemas, env content, or
   code ever reaches a probe. Probes run with an explicit, minimal env (no inheritance), a hard
   timeout, bounded concurrency, and a feature flag to disable entirely.
3. **Masking is app policy** and is documented as such (§9); the library's value-free guarantee
   applies to error reports and is proven by the `secret-never-echoed` scenario.
4. **Supply chain**: SHA-pinned Actions, least-privilege `permissions:` per workflow, committed
   lockfile, Renovate, dependency review on PRs.

---

## 19 · What This Project Intentionally Excludes

| Excluded                                    | Reason                                                                                   |
| ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `.env` file loaders (dotenv)                | The library excludes them by design; the example proves Node's `--env-file` path instead |
| Live database/Redis connections             | Connection strings are validated facts, not services to operate (G5)                     |
| Authentication on the dashboard             | `nest-auth`'s domain; localhost reference app                                            |
| Remote/dynamic config, feature-flag engines | Out of the library's scope; excluded to avoid implying otherwise                         |
| WebSocket push                              | Nothing in this library is event-shaped; polling is the honest transport                 |

---

## 20 · References

- Library repository: `github.com/bymaxone/nest-config` (specification and README are the
  normative API source once published).
- Sibling reference apps: `nest-auth-example`, `nest-logger-example`, `nest-cache-example`
  (structure, design system, quality bar).
- Zod v4 documentation (schema semantics), NestJS 11 documentation (dynamic modules,
  `ConfigurableModuleBuilder` consumers).

## 21 · Document Status

**Version 1.0.0 · 2026-07-06 · authored before implementation.** The Feature Coverage Matrix (§7)
is the living contract: rows flip to verified states as phases land, and any divergence discovered
against the published package is corrected here first, then propagated to the plan and tasks.
