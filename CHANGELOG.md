# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-07-17

Initial reference application for [`@bymax-one/nest-config`](https://github.com/bymaxone/nest-config):
a pnpm monorepo with a NestJS 11 API whose own configuration is validated by the library, plus a
Next.js 16 dashboard that visualizes the library's behavior. TypeScript 5.9 strict, ESM everywhere,
zero datastores, and no Docker.

### Added

- **API (`apps/api`).** `defineEnv` schema over six namespaces plus a deeper `nested.diagnostics`
  group (coercion, defaults, and the `.meta({ env })` legacy override); `BymaxConfigModule.forRootAsync`
  wiring with a caller-owned composed source and the `onValidationError` hook; read-only surface for the
  dashboard (`config/tree`, `config/meta`, `config/mapping`); typed access endpoints (`access/get`,
  `access/has`, `access/all`, and the deep-freeze `access/mutate` probe); `downstream/` factory wiring
  from the `BYMAX_CONFIG` token; the `scoped/` `isGlobal: false` submodule; `strict-demo/`; the
  `testing-cookbook/`; and `health/`.
- **Boot Lab.** Eight curated scenarios that spawn real, short-lived probe processes against broken
  environments with an explicit minimal env, a hard timeout, and single-flight concurrency, capturing
  the exit code and the aggregated value-free report (including a `secret-never-echoed` proof).
- **Dashboard (`apps/web`).** Six pages (Overview, Boot Lab, Mapping Explorer, Access Playground, Strict
  Mode, Testing Cookbook) on the shared Bymax design system, consuming the API over HTTP only via
  TanStack Query. The dashboard never imports the library.
- **Quality bar.** 100% four-metric API unit coverage, 100% web `lib`/`components` coverage (vendored
  `components/ui` excluded), full-route and spawn-based e2e, Playwright journeys, and Stryker mutation
  (api break 100, web lib tier >= 90).
- **Export-usage audit.** `scripts/audit-library-exports.mjs` (run via `pnpm audit:exports`, gated on
  CI) resolves the installed package through its `exports` map, parses the shipped `.d.ts` of both
  subpaths, and fails if any export is neither demonstrated under `apps/` nor listed in
  `.audit-ignore.json` with a reason.
- **Tooling.** pnpm workspaces, ESLint 9 flat config, Prettier, husky + commitlint, Renovate, and a CI
  pipeline (`ci.yml`: the reusable org pipeline plus a dependency-review job gated on public
  visibility). Code scanning runs through GitHub default setup once the repository is public, matching
  the sibling example repositories; no `codeql.yml`/`scorecard.yml` file is committed.

### Security

- Pinned the transitive `postcss` dependency to `>=8.5.10` through a `pnpm.overrides` entry, resolving a
  published advisory that Dependabot could not auto-apply on this pnpm workspace.
