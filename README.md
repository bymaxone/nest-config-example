<p align="center">
  <img src="https://img.shields.io/badge/%40bymax--one-nest--config--example-000000?style=for-the-badge&logo=nestjs&logoColor=E0234E" alt="nest-config-example" />
</p>

<h1 align="center">nest-config-example</h1>

<p align="center">
  <strong>Reference application for <a href="https://github.com/bymaxone/nest-config"><code>@bymax-one/nest-config</code></a></strong><br />
  <sub>NestJS 11 · Next.js 16 · React 19 · Zod 4 · Typed schema · Boot-time validation · Deep-freeze · Testing subpath · Zero infrastructure</sub>
</p>

<p align="center">
  <a href="https://github.com/bymaxone/nest-config-example/actions/workflows/ci.yml"><img src="https://github.com/bymaxone/nest-config-example/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/coverage-100%25-brightgreen?style=flat-square" alt="coverage 100%" />
  <img src="https://img.shields.io/badge/mutation-api%20100%20%C2%B7%20web%20lib%20%E2%89%A590-brightgreen?style=flat-square" alt="mutation api 100 / web lib >= 90" />
  <img src="https://img.shields.io/badge/lib-%40bymax--one%2Fnest--config%200.1.0-6E56CF?style=flat-square" alt="library" />
  <a href="https://github.com/bymaxone/nest-config-example/blob/main/LICENSE"><img src="https://img.shields.io/github/license/bymaxone/nest-config-example?style=flat-square&colorA=000000&colorB=000000" alt="license" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript strict" /></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-24%2B-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 24+" /></a>
  <a href="https://nestjs.com/"><img src="https://img.shields.io/badge/NestJS-11-E0234E?style=flat-square&logo=nestjs&logoColor=white" alt="NestJS 11" /></a>
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 16" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" /></a>
  <a href="https://zod.dev/"><img src="https://img.shields.io/badge/Zod-4-3E67B1?style=flat-square&logo=zod&logoColor=white" alt="Zod 4" /></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind 4" /></a>
  <a href="https://pnpm.io/"><img src="https://img.shields.io/badge/pnpm-10-F69220?style=flat-square&logo=pnpm&logoColor=white" alt="pnpm 10" /></a>
</p>

<!--
  The CI badge and the library/tooling badges resolve today. Any public-URL link
  below (repository, license, raw sources) may 404 while the repository is private
  and resolves automatically once it is flipped to public. On that flip the
  visibility-gated dependency-review job in ci.yml begins gating pull requests, and
  CodeQL code scanning activates through GitHub default setup enabled in the
  repository settings, matching the sibling example repositories; no per-repository
  CodeQL or Scorecard workflow file is committed.
-->

<p align="center">
  <a href="https://github.com/bymaxone/nest-config">📦 Library</a> ·
  <a href="#-quick-start">🚀 Quick Start</a> ·
  <a href="#-whats-inside">✅ Features</a> ·
  <a href="#-architecture">🏗️ Architecture</a> ·
  <a href="#-endpoints">🛰️ Endpoints</a> ·
  <a href="docs/TECHNICAL_SPECIFICATION.md">📖 Docs</a>
</p>

---

## ✨ Overview

`@bymax-one/nest-config` is the **what**; this repository is the **how**. It is a runnable,
production-shaped demo that exercises **every public export** of the library across a NestJS API and a
first-class Next.js dashboard. It is three things at once:

- **A runnable demo.** `pnpm install && pnpm dev` brings up a NestJS service whose own configuration is
  validated once at boot by the library, plus a Next.js dashboard that renders the frozen config tree,
  the name-mapping table, the typed accessor, and the fail-fast Boot Lab. No Docker, no database, no
  Redis: connection strings are validated as facts, never dialed.
- **A knowledge base.** Every public symbol is referenced from real code, and the contract is enforced
  in CI by an export-usage audit (`scripts/audit-library-exports.mjs`): the canonical place to learn how
  to write the `defineEnv` schema, wire `forRootAsync` with a composed source, read config with
  compile-time dot-path inference, feed sibling modules from the frozen config, and test with the
  `./testing` subpath.
- **A copy-paste reference.** `apps/api/src/config/env.schema.ts` and `apps/api/src/app.module.ts`
  exercise the schema and registration surface once, so adopting the library is a matter of lifting the
  wiring you need.

It is a sibling of [`nest-auth-example`](https://github.com/bymaxone/nest-auth-example) and
[`nest-cache-example`](https://github.com/bymaxone/nest-cache-example) and follows the same blueprint,
voice, and quality bar: **100% test coverage**, a **Stryker mutation gate** (api 100 · web lib >= 90),
English-only, and Conventional Commits.

> **Why a whole app for a config library?** The library's most important behavior happens **before the
> application exists**: a misconfigured process refuses to boot and prints one aggregated, value-free
> report. A README cannot show a process that never started, so the Boot Lab (below) spawns real,
> short-lived probe processes against curated broken environments and streams their exit codes and
> captured reports to the dashboard. You see fail-fast actually happen.

---

## 🚀 Quick start

```bash
git clone https://github.com/bymaxone/nest-config-example.git
cd nest-config-example
pnpm install
pnpm dev                 # api → http://localhost:3001 · web → http://localhost:3000
```

| Surface                | URL                                 |
| ---------------------- | ----------------------------------- |
| Dashboard (`apps/web`) | <http://localhost:3000>             |
| API health             | <http://localhost:3001/health>      |
| Masked config tree     | <http://localhost:3001/config/tree> |

> **Zero infrastructure.** There is no Docker, no datastore, and no `.env` step required to start: the
> API dev script boots from [`apps/api/.env.example`](apps/api/.env.example), whose values are
> public-safe placeholders. To customize, edit that file (or copy it to `apps/api/.env`); the dashboard
> reads `NEXT_PUBLIC_API_URL` and defaults to `http://localhost:3001`.

> **Pre-publish library.** `@bymax-one/nest-config@0.1.0` is complete in its own repo but not yet on
> npm, so it is consumed here via a local `file:` link to the sibling `../nest-config` checkout. Build
> that checkout first (`cd ../nest-config && pnpm install && pnpm build`); the switch to the npm range
> is a tracked follow-up.

---

## 🔥 What's inside

**Schema & name mapping** (`config/env.schema.ts` · `mapping/`)

- ✅ `defineEnv` over the namespaces `server`, `database`, `redis`, `auth`, `mail`, `features`, `log`,
  plus a deeper `nested.diagnostics` group, with `z.coerce.*`, `.default(...)`, and `typeof schema.infer`
- ✅ Deterministic `namespace.leaf` to `NAMESPACE_LEAF` mapping, plus the `.meta({ env })` legacy override
  (`database.url` reads `DB_CONNECTION_STRING`), surfaced as a highlighted row in the Mapping Explorer

**Boot-time validation & fail-fast** (`boot-lab/` · `probes/`)

- ✅ Real probe processes: eight curated scenarios spawn a minimal Nest bootstrap with an explicit,
  minimal env and capture `{ exitCode, report, durationMs }`; the process never binds a port on failure
- ✅ Aggregated value-free report (all violations in one pass), every issue code
  (`BYMAX_CONFIG_MISSING` / `INVALID` / `UNKNOWN_KEY`), the `onValidationError` hook, and a
  `secret-never-echoed` scenario that scans the report to prove a planted value is absent

**Typed access & immutability** (`access/`)

- ✅ `ConfigService.get` with compile-time dot-path inference, `has`, and `getAll` on the frozen root,
  pinned by an `@ts-expect-error` inference probe that the typecheck gate enforces
- ✅ A deep-freeze mutation probe that returns the caught `TypeError` verbatim, proving immutability

**DI composition & downstream wiring** (`app.module.ts` · `config/secrets-overlay.ts` · `downstream/`)

- ✅ `forRootAsync` with a caller-owned `{ ...process.env, ...overlay }` source (no precedence engine
  claimed), and the `BYMAX_CONFIG` token feeding a sibling-style module factory from the frozen config

**Module scoping & strict mode** (`scoped/` · `strict-demo/`)

- ✅ `forRoot` with `isGlobal: false`, proven by an e2e assertion that outside injection fails
- ✅ `strict: false` default versus `strict: true` unknown-key rejection, contrasted on the Strict page

**Testing subpath** (`apps/api` unit + e2e · `testing-cookbook/`)

- ✅ `createTestConfig` builds every service's config, and `configTestingModule` wires a `TestingModule`;
  the same production pipeline runs in tests, rendered as a copy-paste cookbook from the real spec files

**Quality bar**

- ✅ **100% unit coverage** (api Jest four-metric + web Vitest) · full-route e2e · spawn-based Boot Lab
  e2e · Playwright journeys
- ✅ **Stryker mutation** (api break 100 · web lib >= 90) · **export-usage audit** on CI · no Swagger
  (JSDoc + Zod DTOs) · English-only · Conventional Commits · zero suppression comments

---

## 🛰️ Endpoints

The API runs on **`http://localhost:3001`**. Routes grouped by area; the full contracts live in
**[TECHNICAL_SPECIFICATION.md §10](docs/TECHNICAL_SPECIFICATION.md#10--backend-design-appsapi)**.

| Area        | Method + path                                                                                 | Purpose                                                                      |
| ----------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Config tree | `GET /config/tree` · `GET /config/meta`                                                       | Masked frozen tree; strict flag, namespaces, leaf count, validation duration |
| Mapping     | `GET /config/mapping`                                                                         | Path to variable to type to default to override flag                         |
| Access      | `GET /access/get?path=` · `GET /access/has?path=` · `GET /access/all` · `POST /access/mutate` | Typed `get`/`has`, frozen root, deep-freeze mutation probe                   |
| Downstream  | `GET /downstream/options`                                                                     | Options a sibling module receives, built from the `BYMAX_CONFIG` token       |
| Scoped      | `GET /scoped/info`                                                                            | `isGlobal: false` submodule with its own schema (`forRoot`)                  |
| Strict      | `GET /strict/scenarios`                                                                       | Strict-mode scenario metadata consumed by the Strict page                    |
| Boot Lab    | `GET /boot-lab/scenarios` · `POST /boot-lab/run` · `GET /boot-lab/runs/:id`                   | Scenario registry, spawn + capture, run lookup                               |
| Cookbook    | `GET /cookbook/recipes`                                                                       | Testing recipes rendered from the real spec files                            |
| Health      | `GET /health`                                                                                 | Liveness, uptime, served-request counter, boot validation duration           |

A public landing page fronts the app; the dashboard mirrors these across seven pages under
`/dashboard`:

| Page              | Route                    | Content                                                                                  |
| ----------------- | ------------------------ | ---------------------------------------------------------------------------------------- |
| Landing           | `/`                      | Public entry point: the library's feature coverage and the way into the dashboard        |
| Overview          | `/dashboard`             | Health strip, masked config tree, environment table                                      |
| Boot Lab          | `/dashboard/boot-lab`    | Scenario cards with expected codes, Run action, captured report, value-absent proof chip |
| Mapping Explorer  | `/dashboard/mapping`     | Path to variable table, legacy overrides highlighted, copy-as-`.env`                     |
| Access Playground | `/dashboard/access`      | `get`/`has` runners with inferred-type chips, `getAll` tree, the immutability probe      |
| Composition       | `/dashboard/composition` | The `BYMAX_CONFIG` token demo and the scoped, module-local registration                  |
| Strict Mode       | `/dashboard/strict`      | `strict: false` versus `strict: true`, unknown-key issue highlighted                     |
| Testing Cookbook  | `/dashboard/testing`     | The three testing recipes rendered from source with file links                           |

---

## 🏗️ Architecture

```
   apps/web (Next.js 16 · React 19 · Tailwind 4 · shadcn new-york · forced dark)
   landing page at / · 7 dashboard pages under /dashboard:
   Overview · Boot Lab · Mapping · Access · Composition · Strict · Testing
   NEVER imports the library: talks to apps/api over HTTP only (TanStack Query, polling)
        │ REST (JSON, typed fetch wrapper in lib/api-client.ts)
        ▼
   ┌──────────────────────────────────────────────────────────────────────┐
   │ apps/api (NestJS 11)                                                  │
   │ BymaxConfigModule.forRootAsync({ schema, source, onValidationError }) │
   │   boots once · validates once · deep-freezes · registers tokens      │
   │ ConfigService<AppConfig> -> config-tree · mapping · access · health  │
   │ BYMAX_CONFIG (Symbol) -> downstream factory-wiring demo              │
   └───────────────────────────────┬──────────────────────────────────────┘
                                    │ child_process (short-lived, explicit env)
                                    ▼
   ┌──────────────────────────────────────────────────────────────────────┐
   │ Boot probes (probes/boot-probe.ts): a minimal Nest bootstrap launched │
   │ per scenario. Exits 0 (valid) or non-zero, printing the aggregated,   │
   │ value-free BymaxConfigValidationError report. The API captures        │
   │ { exitCode, report, durationMs } for the dashboard.                   │
   └──────────────────────────────────────────────────────────────────────┘
```

`apps/api` and `apps/web` are independently deployable. The dashboard imports **none** of the library
(it is server-side by scope, so keeping it out of the browser bundle is itself the honest
demonstration). Full diagram and contracts in
**[docs/TECHNICAL_SPECIFICATION.md §3](docs/TECHNICAL_SPECIFICATION.md#3--architecture-at-a-glance)**.

> **Coverage rule.** Every public export of `@bymax-one/nest-config` (the `.` and `./testing` subpaths)
> is referenced from at least one file under `apps/`. `scripts/audit-library-exports.mjs` (run via
> `pnpm audit:exports`, gated on CI) resolves the installed package through its `exports` map, parses the
> shipped `.d.ts`, and fails if any export is neither demonstrated under `apps/` nor listed in
> [`.audit-ignore.json`](.audit-ignore.json) with a stated reason.

---

## ✅ Feature coverage

The spec's **[§7 Feature Coverage Matrix](docs/TECHNICAL_SPECIFICATION.md#7--feature-coverage-matrix)** is
the contract: all 35 rows, every public export of both subpaths plus each documented guarantee, are
demonstrated somewhere under `apps/`. The audit reports **19 of 20 exports demonstrated**; the one
documented exception is the internal `BYMAX_CONFIG_OPTIONS` DI token (matrix row 17).

| Group                            | Demonstrated in                                                            | Matrix rows       |
| -------------------------------- | -------------------------------------------------------------------------- | ----------------- |
| Schema & name mapping            | `config/env.schema.ts` · `mapping/`                                        | 1-6, 33           |
| Boot-time validation & fail-fast | `boot-lab/` · `probes/` · `config/on-validation-error.ts`                  | 4, 19-29, 34      |
| Typed access & immutability      | `access/` · `access/inference.probe.ts`                                    | 13, 14, 15, 18    |
| DI composition & downstream      | `app.module.ts` · `config/secrets-overlay.ts` · `downstream/`              | 8, 9, 10, 16, 35  |
| Module scoping & strict mode     | `scoped/` · `strict-demo/`                                                 | 7, 11, 12, 26, 27 |
| Error model                      | `test/validation-error.e2e-spec.ts` · `probes/boot-probe.ts`               | 23                |
| Testing subpath                  | `apps/api` unit + e2e · `testing-cookbook/` · `test/cjs-require.spec.ts`   | 30, 31, 32        |
| Options-token boundary           | Documented (not injectable downstream); `config-tree/` reports strict flag | 17 (⛔ reasoned)  |

> The library exports `BYMAX_CONFIG_OPTIONS`, but the shipped module binds it internally and does not
> export it for downstream injection. This app reads the strict flag from its own registration constant
> and reports it through `/config/meta`, so the token has no consumer-facing call site. It is listed in
> [`.audit-ignore.json`](.audit-ignore.json) with that reason, and the audit still echoes it so it never
> disappears silently.

---

## 🧑‍💻 Try it with curl

Reproduce the headline behaviors from a terminal, no dashboard required. The API is on
`http://localhost:3001`; `jq` is optional but makes the JSON readable. Start the stack first
(`pnpm install && pnpm dev`).

**1 · Fail-fast, aggregated, value-free.** The `invalid-values` Boot Lab scenario spawns a probe against
three broken variables at once. The probe exits non-zero and the captured report names every offending
variable and its expected constraint, never the received value.

```bash
curl -s -X POST http://localhost:3001/boot-lab/run \
  -H 'content-type: application/json' -d '{"scenarioId":"invalid-values"}' | jq
# → "outcome": "validation-failure", "exitCode": 1, "issueCount": 3,
#   "detectedCodes": ["BYMAX_CONFIG_INVALID"],
#   reportText lists DB_CONNECTION_STRING / DATABASE_POOL_MAX / AUTH_JWT_SECRET
#   with their expected constraints and no values.
```

The `secret-never-echoed` scenario plants a recognizable fake secret, then scans the report to prove it
is absent:

```bash
curl -s -X POST http://localhost:3001/boot-lab/run \
  -H 'content-type: application/json' -d '{"scenarioId":"secret-never-echoed"}' \
  | jq '.proofs'
# → { "expectedCodesMatched": true, "plantedSecretAbsent": true }
```

**2 · Name mapping and the legacy override.** The mapping table shows each config path, its resolved
environment variable, coerced type, whether it has a default, and whether `.meta({ env })` overrode the
name. `database.url` is the highlighted override: it reads `DB_CONNECTION_STRING`, not `DATABASE_URL`.

```bash
curl -s http://localhost:3001/config/mapping | jq '.[] | select(.overridden)'
# → { "path": "database.url", "variable": "DB_CONNECTION_STRING",
#     "type": "url", "hasDefault": false, "overridden": true }
```

**3 · Deep-freeze immutability.** The mutation probe attempts to write to the frozen config and returns
the caught error verbatim, proving the object entered the DI container deep-frozen.

```bash
curl -s -X POST http://localhost:3001/access/mutate | jq
# → { "threw": true, "errorName": "TypeError",
#     "message": "Cannot assign to read only property 'port' of object '#<Object>'",
#     "valueUnchanged": true }
```

---

## 🧪 Tests

```bash
pnpm audit:exports   # export-usage contract: every library export demonstrated or reasoned-ignored
pnpm test:cov        # unit: api (Jest, 100% four-metric) + web (Vitest, 100% lib + components)
pnpm test:e2e        # e2e: api full-route + spawn-based Boot Lab + module-compilation harness; web Playwright
pnpm mutation        # Stryker: api break 100 · web lib >= 90 (run locally / nightly, never per PR)
pnpm lint && pnpm typecheck && pnpm format:check
```

Test suites run **sequentially, one at a time** (`maxWorkers: '50%'` baked into every config); the Boot
Lab e2e serializes its probe spawns. There is no datastore and no Docker in any tier.

---

## 📖 Documentation

| Doc                                                        | What it covers                                                             |
| ---------------------------------------------------------- | -------------------------------------------------------------------------- |
| [TECHNICAL_SPECIFICATION](docs/TECHNICAL_SPECIFICATION.md) | Architecture, API contracts, and the Feature Coverage Matrix (master spec) |
| [DEVELOPMENT_PLAN](docs/DEVELOPMENT_PLAN.md)               | The phased build plan, dependency graph, and quality gates                 |
| [DESIGN_SYSTEM](docs/DESIGN_SYSTEM.md)                     | Frontend design standard shared by every `nest-*-example` dashboard        |
| [tasks/README](docs/tasks/README.md)                       | Per-phase task files and the execution guide for agents                    |

---

## 🔒 Security

Please **do not** open a public issue, discussion, or pull request for a security vulnerability. For a
vulnerability in **this example** (an API route, the dashboard, the build/CI, or a dependency), email
**support@bymax.one** with `[security] nest-config-example` in the subject line. For a vulnerability in
the **library itself** (`@bymax-one/nest-config`), report it against
[its repository](https://github.com/bymaxone/nest-config) instead.

The Boot Lab is a closed surface (static scenario ids only; probes run with an explicit minimal env, a
hard timeout, single-flight concurrency, and behind a feature flag), masking is documented app policy
rather than a library feature, and connection strings are validated but never dialed. Security fixes are
triaged ahead of feature work.

---

## 📄 License

[MIT](LICENSE) © [Bymax One](https://bymax.one)

Library source: [`@bymax-one/nest-config`](https://github.com/bymaxone/nest-config), MIT.

---

<p align="center">
  <sub>Built by <a href="https://github.com/bymaxone">Bymax One</a> to demonstrate <a href="https://github.com/bymaxone/nest-config">@bymax-one/nest-config</a>.</sub>
</p>
