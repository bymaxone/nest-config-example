# Autopilot Config — nest-config-example

> Per-project parameters for /bymax-workflow:autopilot. Reviewed and
> approved by the operator before the first run. The planning docs own WHAT
> to build; this file owns HOW the chain runs.

## Identity

- **Project root**: the repository working directory (run autopilot from the repo root).
  The sibling library checkout is expected one level up, at `../nest-config`.
- **GitHub repo**: bymaxone/nest-config-example (visibility: private — flips public after Phase 07)
- **Default branch**: main
- **Product summary**: Reference (dogfood) application for `@bymax-one/nest-config`:
  a pnpm monorepo with a NestJS 11 API (`apps/api`) whose own configuration is validated
  by the library, plus a Next.js 16 dashboard (`apps/web`) that visualizes the library's
  behavior. TypeScript 5.9 strict, ESM everywhere, zero datastores and zero Docker.
  The defining constraint: the library is consumed strictly as an external package
  through its published `exports` map (never a workspace member, never a `paths` alias)
  — currently via a `file:` link to the built sibling checkout, npm publication
  deferred — and `apps/web` never imports it at all.
- **Roadmap file**: docs/DEVELOPMENT_PLAN.md
- **Tasks index**: docs/tasks/README.md
- **Phases**: 8 phases / 38 tasks (phase files docs/tasks/phase-NN-*.md)

## External preconditions

**Operator decision (2026-07-17): npm publication of `@bymax-one/nest-config` is
deferred.** The library is consumed through the documented interim route (spec §8.1):
a `file:` link to the **built** sibling checkout at `../nest-config` (v0.1.0, source
complete, `apps/api` declares `file:../../../nest-config`). No phase is blocked on
publication; the semver switch to npm `^0.1.0` becomes a tracked follow-up when the
package publishes (note recorded by task 1.1), not part of this run.

| Applies to | Check (exit 0 = OK)                                                                                                                | On failure                                                                                                                                                                                |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| phases 1+  | `test -f ../nest-config/dist/index.mjs && test -f ../nest-config/dist/index.d.ts && test -f ../nest-config/dist/testing/index.mjs` | rebuild deterministically: `pnpm --dir ../nest-config install && pnpm --dir ../nest-config build`; if the build itself fails, mark P1 ⛔ on the library build in both dashboards and STOP |

Phase 00 is never blocked. No Docker/Testcontainers requirement exists anywhere in this
plan (no datastores by design) — there is no launch-blocking runtime check.

## Model policy

| Phase | Model   | Rationale                                                                                                                               |
| ----- | ------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | sonnet  | mechanical toolchain scaffold on a fully specified checklist (spec §6, §17)                                                             |
| 1     | inherit | first contact with the consumed library — reconciling spec §4 against the shipped `.d.ts`; invented APIs are the failure mode           |
| 2     | inherit | first real library wiring (`forRootAsync`, six-namespace schema, legacy override) plus the masking surface — security-adjacent judgment |
| 3     | inherit | security-sensitive: spawned probe processes, explicit-env isolation, the secret-never-echoed proof, closed HTTP surface                 |
| 4     | sonnet  | demonstration modules on established wiring; contracts are CI-enforced by `@ts-expect-error` probes and negative e2e, not judgment      |
| 5     | sonnet  | UI pages on an established API and a design system copied verbatim from `nest-auth-example`                                             |
| 6     | inherit | hardening phase: 100% four-metric coverage, Stryker `break: 100`, equivalent-mutant protocol — gap analysis needs the strong tier       |
| 7     | inherit | final audit phase: export-audit script over published `.d.ts`, public-readiness review                                                  |

Fix sub-agents always escalate to inherit when a phase stalls on review/CI findings.

**Heavy phases** (silent-death watch widened to ~120 min): 6 (Playwright browser
install + journeys, Stryker mutation runs on two apps).

## Gates

| Gate (local command)                                                                                                                                    | Active from |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `pnpm lint && pnpm typecheck && pnpm format:check`                                                                                                      | phase 0     |
| `pnpm --filter api test` (Jest, `maxWorkers: '50%'`; 100% four-metric coverage enforced from phase 6)                                                   | phase 2     |
| `pnpm --filter api build`                                                                                                                               | phase 2     |
| `pnpm --filter api test:e2e` (Jest + supertest; Boot Lab probes serialized)                                                                             | phase 3     |
| `pnpm --filter web test` (Vitest, `maxWorkers: '50%'`; 100% on `lib/**` + `components/**`, vendored `components/ui/**` excluded, enforced from phase 6) | phase 5     |
| `pnpm --filter web build`                                                                                                                               | phase 5     |
| `pnpm --filter web test:e2e` (Playwright journeys)                                                                                                      | phase 6     |
| Stryker mutation: api `break: 100`, web lib tier ≥ 90 (run locally by the phase-6 implementer; in CI a manually-triggered/nightly job, never per-PR)    | phase 6     |
| `pnpm audit:exports` (export-audit script exits 0)                                                                                                      | phase 7     |

Test suites run **sequentially, one at a time** — never two suites concurrently, never
parallel agents running tests (`NODE_OPTIONS=--max-old-space-size=4096` as a guard).

**Expected-skip CI checks**: `codeql.yml` and `scorecard.yml` jobs are conditioned on
the repository being public (`if: github.event.repository.private == false`) — they
report as skipped while the repo is private and count as pass. Never deleted. See
_Repository visibility_ under Custom conventions for the general rule.

## Invariant greps

Each check must produce **no output** to be clean. The block below is exit-code-safe: the
`check` helper captures the grep output and fails (exit 1) only when it is non-empty, so the
whole block **exits 0 when every invariant holds** and non-zero on the first violation (safe
under `set -e` or as a CI gate step). A grep over a path that does not exist yet passes
vacuously. Goes into every implementer's phase-wide gate run.

```bash
set -uo pipefail
fail=0
# Prints violations and flags failure; a clean invariant produces nothing and keeps exit 0.
check() { local out; out=$(eval "$1" 2>/dev/null || true); if [ -n "$out" ]; then printf 'INVARIANT VIOLATED (%s):\n%s\n' "$2" "$out"; fail=1; fi; }

# The dashboard never imports the library (spec §13, plan §4)
check 'grep -rn "@bymax-one/nest-config" apps/web | grep -v node_modules' \
  'apps/web must not import the library'

# ./testing subpath only from test files, never runtime code (spec §8.2)
check "grep -rln '@bymax-one/nest-config/testing' apps/api/src | grep -vE '\.(spec|test)\.ts\$|/test/'" \
  './testing imported outside a test file'

# No process.env reads outside the module registration path (phase-02 rule 3)
check "grep -rn 'process\.env' apps/api/src --include='*.ts' | grep -vE 'apps/api/src/(config/|main\.ts)'" \
  'process.env read outside config/ or main.ts'

# No suppression comments anywhere (plan §4)
check "grep -rnE '@ts-ignore|@ts-expect-error|eslint-disable|istanbul ignore' apps --include='*.ts' --include='*.tsx' | grep -v node_modules | grep -vE 'type-probes|\.probe\.'" \
  'suppression comment present'

# No placeholder files (plan §4)
check 'find . -path ./node_modules -prune -o \( -name ".gitkeep" -o -name ".keep" \) -print' \
  'placeholder file present'

# No plan/phase references in committed code or config (plan §4, timeless comments)
check "grep -rniE 'phase [0-9]|fase [0-9]|\bP[0-9]-[0-9]\b' apps .github --include='*.ts' --include='*.tsx' --include='*.yml' --include='*.json' | grep -v node_modules" \
  'plan/phase reference in committed code or config'

exit $fail
```

Exception baked into the suppression check: `@ts-expect-error` is **required** inside the
compile-time inference probes (spec matrix 13, phase-04 rule 1) — those live in dedicated
probe/type-probe test files, which the check excludes. Anywhere else it is a violation.

## Security invariants & review focus

- **No secrets in the repo, ever.** `.env.example` carries placeholders only; Boot Lab
  scenario "secrets" are obviously fake, recognizable strings planted precisely to prove
  absence — the `secret-never-echoed` e2e must assert the planted value appears nowhere
  in captured probe output (spec §18.1).
- **The Boot Lab is a closed surface.** The HTTP API accepts statically-defined scenario
  ids only; no user-supplied schema, env content, or code ever reaches a probe. Probes
  receive an explicit, minimal env record (never inherit the parent process env), run
  under a hard timeout, single-flight concurrency, and behind a feature flag that can
  disable the surface entirely (spec §18.2).
- **Masking is application policy**, implemented in the app's `mask.ts` and documented
  as NOT a library feature; `GET /config/tree` must mask `auth.jwtSecret` and every
  secret-classified path (spec §18.3, §9).
- **Connection strings are validated, never dialed** — no datastore is ever contacted
  (spec §19); any code that opens a connection is a finding.
- **Supply chain**: GitHub Actions SHA-pinned, least-privilege `permissions:` per
  workflow, committed lockfile, Renovate, dependency review on PRs (spec §18.4).
- **Probe failure taxonomy**: timeout/spawn errors are reported as `infrastructure`,
  never conflated with library validation behavior (spec §15).

Per-phase review focus (for the phases the model policy marks security-sensitive):

| Phase | Focus                                                                                                                                  |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 2     | masking completeness on the tree endpoint; no `process.env` outside registration; legacy-override row correctness in `/config/mapping` |
| 3     | spawn safety: explicit env (no inheritance), hard timeout, single-flight, scenario-id-only surface, planted-secret absence assertion   |
| 6     | no threshold lowering, no coverage exclusions hiding gaps, no `istanbul ignore`                                                        |
| 7     | README claims verifiable; export audit and coverage matrix agree; repo genuinely public-ready                                          |

## Review bot

- **Reviewer**: `copilot-pull-request-reviewer[bot]` (request with
  `gh pr edit <PR#> --add-reviewer copilot-pull-request-reviewer[bot]`) — mandated by
  plan §4: Copilot review on every PR, all findings addressed down to nit severity.
- **Review-bot timeout**: 15 minutes — a request pending this long with no review
  submitted is treated as bot-unresponsive: the request is removed, a factual PR comment
  records it, and the gate proceeds CI-only (the implementer's zero-findings review
  floor already ran before the PR).

## Merge policy

- **Method**: squash (delete branch on merge — always; branch names `feat/phase-NN-<slug>`)
- **Grace window**: 5 minutes since last push
- **Review-bot timeout**: 15 minutes (see Review bot above)
- **Stall limit**: 3 full fix cycles on the same phase → 🟡/⛔ + notify + STOP

## Branch protection (org rulesets — governs every push to `main`)

`main` is protected by GitHub **org rulesets**, not classic branch protection. This
changes how the chain writes to `main`:

- **`copilot-code-review`** (no bypass actors — applies to everyone, including org admins):
  - **A pull request is required for ALL changes to `main`** — the orchestrator's own
    doc/dashboard changes included. **Never push doc commits straight to `main`**; a direct
    push is rejected with _"Changes must be made through a pull request."_
  - `required_approving_review_count: 0`, no code-owner review, no required status checks,
    no thread-resolution requirement — so a PR is **mergeable by its author** once the
    autopilot gate holds (the autopilot gate is deliberately stricter than the repo
    minimum; keep honoring it).
  - **Linear history required** → **squash or rebase only, never a merge commit**
    (autopilot already squashes).
  - **Copilot code review is auto-requested on every PR and every push** (`review_on_push`,
    incl. drafts) org-wide — so the implementer's explicit
    `gh pr edit --add-reviewer copilot-pull-request-reviewer[bot]` is best-effort/redundant
    (tolerate a "already requested" error). The merge gate's no-pending-request /
    no-open-threads / no-newer-review terms apply to whatever Copilot posts.
- **`protect-default-branch`**: `non_fast_forward` + `deletion` blocks; **OrganizationAdmin
  bypasses this ruleset only** — it does **not** grant a bypass of the PR requirement above.

**Consequence for STEP 5 of the run loop.** The playbook's "commit `docs(plan): mark P<N>
complete`, push" to `main` is **not possible directly** here. Instead: the implementer's
phase-close writes the full dashboard state (phase row, counters, completion log) **inside
the phase PR**, so a single squash-merge lands both the code and the Done-on-merge dashboard
update. The orchestrator's post-merge audit then **verifies** that state via `gh`/`git`; if
a correction is needed it rides the **next** phase's PR (or a tiny dedicated `docs(plan):`
PR), never a direct push. The initial planning baseline (this config + the plan/spec edits)
likewise landed on `main` via its own `docs/planning-baseline` PR before Phase 00 started.

## Custom conventions

- **Repository visibility — build for public, gate on the condition**: the repo is
  **currently private and will be flipped to public** once Phase 07 lands. Every feature,
  workflow, badge, or link must be authored assuming the eventual public state, but any
  capability that _requires_ public visibility must be **conditioned on the visibility
  status** (`if: github.event.repository.private == false` in CI, or the equivalent
  runtime/`gh` check elsewhere) so it lies dormant while private and **activates
  automatically at the flip — never a hardcoded assumption and never a manual edit at
  flip time**. Concretely: `codeql.yml`/`scorecard.yml` jobs stay visibility-gated (they
  skip while private, pass as skips); README badges and public-URL links may 404 while
  private and resolve on flip (acceptable, not a failure); anything reading from the
  public repo (raw URLs, public API endpoints, release assets) must first verify
  visibility rather than assume it. When in doubt, gate it on the condition.
- **Architecture override on phase-close tasks**: each phase's last task file tells its
  executor to open the PR, request review, and merge. Under autopilot, the implementer
  performs everything up to and including opening the PR and requesting the Copilot
  review; **merging, dashboard finalization commits, and branch deletion belong to the
  orchestrator exclusively.** An implementer claiming to have merged is confabulating —
  verify real state via `gh`.
- **The library is consumed as an external package only**: resolved through the built
  `dist/` + `exports` map of the `file:`-linked sibling checkout (`file:../../../nest-config`
  from `apps/api`); never a workspace member, never a `tsconfig` `paths` alias, never an
  import of its `src/`. Implementers consume its README + `.d.ts` like a real consumer
  and never read the library's source files.
- **Spec reconciliation direction**: where the shipped API differs from spec §4's assumed
  surface, the docs are corrected (spec first, then plan/tasks) in the same phase-01 PR —
  never silently adapted around.
- **Design parity is an acceptance criterion** (phase 5): the frontend mirrors
  **`nest-auth-example`** (`../nest-auth-example/apps/web`) — that sibling is the canonical
  UI reference for this project. `globals.css`, `tailwind.config.ts`, `components.json`,
  `postcss.config.mjs`, and the entire `components/ui/**` shadcn set are copied **verbatim,
  byte-identical** from it; the app shell (topbar + grouped sidebar, forced dark, Geist,
  glass surfaces, orange accent) is reproduced identically, differing only in the
  `nest-config-example` wordmark, nav labels, and page content. `docs/design_system.html`
  is the token source of truth and must agree with what is copied. Web tooling that is
  coupled to the cloned app (`vitest.config.ts`, `playwright.config.ts`, the web
  `stryker.config.json`) is likewise taken from `nest-auth-example`.
- **No Swagger** — JSDoc controllers + Zod DTOs (sibling convention). All web server
  state via TanStack Query, polling only.
- **Token economy for implementers** (tasks README): read only the task block and the
  REQUIRED READING sections it lists; never load whole planning docs.
- **Docs style**: English only, timeless comments (doc-section references allowed,
  plan-stage references banned); no em dashes in shipped code, CI config, or the
  public-facing README that Phase 07 produces (the internal planning docs are exempt);
  no `.gitkeep`; and never any AI-attribution trailer in commits, PR titles, PR bodies,
  or comments.
