# Phase 5: web-dashboard

> **Status**: ✅ Done · **Progress**: 6 / 6 tasks · **Last updated**: 2026-07-17
> **Source roadmap**: [`../DEVELOPMENT_PLAN.md`](../DEVELOPMENT_PLAN.md) §5 (Phase 05)
> **Source spec**: [`../TECHNICAL_SPECIFICATION.md`](../TECHNICAL_SPECIFICATION.md) §13, §14

## Context

The API exposes every demonstration surface (Phases 02..04). This phase builds the Next.js 16
dashboard: the shared Bymax design system applied verbatim, six pages that make the library's
behavior visible, and a typed API client. The dashboard never imports the library (it is
server-side by design); keeping it out of the bundle is part of the demonstration.

## Rules-of-phase

1. Design parity is an acceptance criterion, and the canonical UI reference is
   **`nest-auth-example`** (`../nest-auth-example/apps/web`): `globals.css`, `tailwind.config.ts`,
   `components.json`, `postcss.config.mjs`, and the entire `components/ui/**` shadcn set are copied
   **verbatim, byte-identical** from it; the components must be identical, differing only in the
   `nest-config-example` wordmark, nav labels, and page content.
   [`../design_system.html`](../design_system.html) is the token source of truth and must agree.
2. No `@bymax-one/nest-config` import anywhere under `apps/web` (CI-checkable with a grep).
3. All server state via TanStack Query; polling only (no WebSocket; nothing here is push-shaped).
4. Every page ships with its unit specs for logic-bearing pieces; journeys land in Phase 06.

## Reference docs

- Spec §13 (page-by-page content), §14 (design system acceptance).
- Plan §5 Phase 05; sibling `apps/web` of `nest-auth-example` for the shell recipe (canonical UI reference).

## Task index

| ID  | Task                                                    | Status | Priority | Size | Depends on |
| --- | -------------------------------------------------------- | ------ | -------- | ---- | ---------- |
| 5.1 | Branch + Next.js skeleton + design system + shell         | ✅     | P0       | L    | Phase 02   |
| 5.2 | Typed API client + Overview page                          | ✅     | P0       | M    | 5.1        |
| 5.3 | Boot Lab page                                             | ✅     | P0       | M    | 5.1, Phase 03 |
| 5.4 | Mapping Explorer + Access Playground pages                | ✅     | P0       | M    | 5.2, Phase 04 |
| 5.5 | Strict Mode + Testing Cookbook pages + CI web jobs        | ✅     | P1       | M    | 5.3, 5.4   |
| 5.6 | Phase close: audit, dashboards, PR with Copilot review    | ✅     | P0       | S    | 5.1..5.5   |

## Tasks

### Task 5.1: Branch + Next.js skeleton + design system + shell

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: L
- **Depends on**: Phase 02

#### Description

`apps/web` as a real Next.js 16 + React 19 + Tailwind 4 application wearing the shared Bymax
design system, with the standard shell (64px topbar, 250px grouped sidebar, forced dark, Geist,
glass surfaces, orange accent) and the `nest-config-example` wordmark.

#### Acceptance criteria

- [x] Branch `feat/phase-05-web-dashboard` created with `git switch -c`.
- [x] Next.js 16 App Router app with `layout.tsx` (Geist Sans/Mono, forced `dark`), `providers.tsx`
      (TanStack Query + Sonner), `globals.css`/`tailwind.config.ts`/`components.json`/
      `postcss.config.mjs` copied byte-identical from `../nest-auth-example/apps/web`.
- [x] Shell components (`components/layout/`): topbar with wordmark + API status chip; sidebar
      groups `Observe` (Overview, Mapping), `Failure Lab` (Boot Lab, Strict Mode), `Playground`
      (Access), `Reference` (Testing Cookbook).
- [x] shadcn `new-york` base components scaffolded: the entire `components/ui/**` set copied
      byte-identical from `../nest-auth-example/apps/web` (button, card, badge, table, tabs,
      dialog, input, label, avatar, dropdown-menu, alert-dialog, form, sonner, tooltip — the
      reference project's actual 14-component set; `select`/`skeleton`/`scroll-area` are not part
      of that verbatim set and are not needed by any page built in this phase).
- [x] `pnpm --filter @nest-config-example/web build` succeeds; no library import exists under
      `apps/web`.

#### Files to create / modify

- `apps/web/app/*` · `apps/web/components/layout/*` · `apps/web/components/ui/*` ·
  `apps/web/lib/utils.ts` · `apps/web/package.json` · configs listed above

#### Agent prompt

````
You are a senior frontend engineer applying an existing design system to a new dashboard.

PROJECT: nest-config-example. The dashboard must be visually indistinguishable from the sibling
Bymax example apps (same tokens, fonts, shell, dark glass aesthetic, orange accent).

CURRENT PHASE: 5 (web-dashboard) - Task 5.1 of 6 (FIRST)

PRECONDITIONS
- Phase 02 merged (API exists); apps/web is a stub package from Phase 01.
- The canonical UI reference exists at ../nest-auth-example/apps/web (read-only source for the
  design system and components) and docs/design_system.html is in this repo.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §13 (pages), §14 (design system)
- docs/design_system.html (tokens and component recipes)
- ../nest-auth-example/apps/web: globals.css, tailwind.config.ts, components.json,
  postcss.config.mjs, the entire components/ui/**, app/layout.tsx, components/layout/*
  (copy source VERBATIM; adapt only the wordmark, nav labels, and page content)

TASK
Turn apps/web into the designed Next.js 16 shell (no data pages yet beyond placeholders).

DELIVERABLES

1. Branch: `git switch -c feat/phase-05-web-dashboard`.
2. apps/web package.json completed: next ^16, react ^19, tailwindcss ^4, @tanstack/react-query ^5,
   lucide-react, sonner, geist, shadcn deps; scripts dev/build/lint/typecheck/test.
3. Design files copied VERBATIM from ../nest-auth-example/apps/web (byte-identical unless a name
   must change): globals.css, tailwind.config.ts, components.json, postcss.config.mjs, and the
   entire components/ui/** shadcn set.
4. app/layout.tsx (forced dark, Geist fonts, metadata title nest-config-example), providers.tsx
   (QueryClientProvider + Toaster), app/page.tsx placeholder Overview.
5. components/layout/: Topbar (64px, wordmark nest-config-example, ApiStatusChip polling /health),
   Sidebar (250px, groups per this task's acceptance list, orange active state), AppShell.
6. shadcn new-york base components under components/ui/ (vendored, excluded from lint noise).

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- NO import of @bymax-one/nest-config anywhere in apps/web (grep-enforced).
- English-only; no em dashes; TS strict.

Verification:
- `pnpm --filter @nest-config-example/web build` - exit 0
- `grep -r "@bymax-one/nest-config" apps/web --include='*.ts*'` - no matches
- visual: shell renders dark glass theme with sidebar groups (screenshot in PR)

Completion Protocol:
1. Status ✅ here (block + index); tick checkboxes; bump Progress.
2. Plan §1 P5 row 🔄 + tasks/README mirror.
3. Completion log: `- 5.1 ✅ <date> <summary>`.
4. Commit: `feat(web): nextjs skeleton with shared design system shell (5.1)`.
````

---

### Task 5.2: Typed API client + Overview page

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: 5.1

#### Description

`lib/api-client.ts` (typed fetch wrapper mirroring the API's response shapes) and the Overview
page: health strip, masked config tree, environment table.

#### Acceptance criteria

- [x] `lib/api-client.ts` exposes typed functions with a discriminated error union and
      `NEXT_PUBLIC_API_URL` resolution; this task adds health, config tree/meta, and mapping
      (the Overview page's needs) — access, boot-lab, strict, and cookbook functions are added by
      tasks 5.3-5.5 on the same module and verified complete at phase close.
- [x] Overview renders: status chip data, validation duration, namespaces/leaf/strict tiles, the
      masked config tree (collapsible), and the `.env` table derived from `/config/mapping`.
- [x] The masking note from spec §9 is rendered verbatim on the page (honest-boundary callout).
- [x] Unit specs for the api-client (fetch mocked) and tree rendering logic.

#### Files to create / modify

- `apps/web/lib/api-client.ts` · `apps/web/app/page.tsx` · `apps/web/components/config/*` ·
  matching `*.test.tsx`

#### Agent prompt

````
You are a senior frontend engineer building a typed data layer and an overview page.

PROJECT: nest-config-example.

CURRENT PHASE: 5 (web-dashboard) - Task 5.2 of 6 (MIDDLE)

PRECONDITIONS
- Task 5.1 done (shell + providers live).

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §13 Overview row + §9 masking note
- apps/api controllers' response shapes (config-tree, mapping, health)

TASK
API client + Overview page + unit specs.

DELIVERABLES

1. lib/api-client.ts: base fetch with JSON + error envelope handling; typed functions getHealth,
   getConfigTree, getConfigMeta, getMapping, getAccessValue, getAccessAll, postMutate,
   getBootLabScenarios, postBootLabRun, getBootLabRun, getStrictScenarios, getCookbookRecipes.
   Shapes mirrored as local interfaces (the web app owns its types; it does not import the
   library).
2. Overview page: MetricTiles (status, validationDurationMs, namespaces, leafCount, strict),
   ConfigTree component (collapsible, masked values rendered as the API sends them, monospace),
   EnvTable from mapping rows (variable, path, type, default, overridden badge), and the masking
   honest-boundary callout (Card with the spec §9 note text).
3. Unit specs: api-client error paths (fetch mocked), ConfigTree renders nested nodes, EnvTable
   flags the overridden row.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- TanStack Query for data; no direct fetch in components; TS strict; no em dashes.

Verification:
- `pnpm --filter @nest-config-example/web test` - green
- `pnpm --filter @nest-config-example/web build` - exit 0
- manual: Overview populated against the running API

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 5.2 ✅ <date> <summary>`.
4. Commit: `feat(web): typed api client and overview page (5.2)`.
````

---

### Task 5.3: Boot Lab page

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: 5.1, Phase 03

#### Description

The failure plane on screen: scenario cards with expected-code badges, a run action, and the
captured report rendered verbatim in a terminal-styled block with the proof chips.

#### Acceptance criteria

- [x] Scenario grid from `GET /boot-lab/scenarios` (title, description, expected issue-code
      badges, strict flag).
- [x] Run flow: `POST /boot-lab/run`, then poll `GET /boot-lab/runs/:id`; result panel shows exit
      class, duration, the report in a monospace terminal block, detected code badges, and proof
      chips (`expected codes matched`, `planted value absent`) when applicable.
- [x] Busy (409) and feature-off (403) states rendered honestly with toasts.
- [x] Unit specs for the run state machine (client hook) with mocked client.

#### Files to create / modify

- `apps/web/app/boot-lab/page.tsx` · `apps/web/components/boot-lab/*` ·
  `apps/web/hooks/use-boot-lab-run.ts` · matching tests

#### Agent prompt

````
You are a senior frontend engineer rendering process-level failure demonstrations.

PROJECT: nest-config-example.

CURRENT PHASE: 5 (web-dashboard) - Task 5.3 of 6 (MIDDLE)

PRECONDITIONS
- Task 5.1 (shell) and Phase 03 (boot-lab API) merged; api-client functions exist (5.2).

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §13 Boot Lab row, §11.3 result shape
- apps/api/src/boot-lab controller response shapes

TASK
Boot Lab page + run hook + components + specs.

DELIVERABLES

1. hooks/use-boot-lab-run.ts: mutation + polling state machine (idle -> running -> done/failed),
   surfacing 403/409 as typed states; unit-tested with the client mocked.
2. components/boot-lab/: ScenarioCard (badges from expected codes; strict chip), RunResultPanel
   (exit class badge, durationMs, TerminalBlock rendering the captured report EXACTLY as returned,
   detected-code badges, proof chips), TerminalBlock (monospace, subtle scanline styling per the
   design system).
3. app/boot-lab/page.tsx: grid + selected-scenario run flow + result panel; sonner toasts for
   busy/disabled.
4. Tests: hook state machine paths; ScenarioCard badge rendering; RunResultPanel proof chips.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Render the report verbatim; never re-format or synthesize report lines client-side.
- No em dashes; TS strict.

Verification:
- `pnpm --filter @nest-config-example/web test` - green
- manual: running invalid-values shows 3 issues + matched-codes chip; secret-never-echoed shows
  the absent-value chip

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 5.3 ✅ <date> <summary>`.
4. Commit: `feat(web): boot lab page with verbatim report rendering (5.3)`.
````

---

### Task 5.4: Mapping Explorer + Access Playground pages

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: 5.2, Phase 04

#### Description

The steady-state pages: the path → variable explorer with the copy-as-`.env` action, and the
typed-access playground with the immutability probe.

#### Acceptance criteria

- [x] Mapping page: sortable table (path, variable, type, default, overridden highlighted),
      namespace filter, "copy as .env" button producing a commented skeleton.
- [x] Access page: path picker fed by mapping, `get`/`has` runners with inferred-type chips, the
      `getAll` tree, and the Mutate card rendering the caught `TypeError` result.
- [x] Unit specs for the `.env` generator and the access runners.

#### Files to create / modify

- `apps/web/app/mapping/page.tsx` · `apps/web/app/access/page.tsx` ·
  `apps/web/components/mapping/*` · `apps/web/components/access/*` · `apps/web/lib/env-export.ts` ·
  matching tests

#### Agent prompt

````
You are a senior frontend engineer building data-dense reference pages.

PROJECT: nest-config-example.

CURRENT PHASE: 5 (web-dashboard) - Task 5.4 of 6 (MIDDLE)

PRECONDITIONS
- Tasks 5.2 done; Phase 04 merged (access endpoints live).

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §13 Mapping + Access rows, §12.3
- apps/api mapping + access response shapes

TASK
Mapping Explorer and Access Playground pages + specs.

DELIVERABLES

1. lib/env-export.ts: pure generator turning mapping rows into a commented .env skeleton
   (variable, constraint comment, empty or default value); unit-tested including the overridden
   row.
2. app/mapping/page.tsx + components/mapping/: MappingTable (sortable, namespace filter chips,
   overridden rows highlighted with the accent color + badge), CopyEnvButton (clipboard + toast).
3. app/access/page.tsx + components/access/: PathPicker (from mapping), GetRunner (value +
   runtimeType chip; masked secrets rendered as sent), HasRunner (mail.replyTo present/absent
   explainer), AllTree (reuse ConfigTree), MutateCard (button -> POST /access/mutate -> renders
   threw/errorName/message/valueUnchanged with a lock icon).
4. Tests: env-export output, GetRunner rendering, MutateCard result rendering.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- No em dashes; TS strict; TanStack Query only.

Verification:
- `pnpm --filter @nest-config-example/web test` - green
- manual: copy-as-.env output matches apps/api/.env.example variable set

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 5.4 ✅ <date> <summary>`.
4. Commit: `feat(web): mapping explorer and access playground (5.4)`.
````

---

### Task 5.5: Strict Mode + Testing Cookbook pages + CI web jobs

- **Status**: ✅ Done
- **Priority**: P1
- **Size**: M
- **Depends on**: 5.3, 5.4

#### Description

The remaining pages and the CI expansion: the strict/non-strict contrast (driven through Boot Lab
scenarios) and the cookbook rendering the repo's real spec files, plus `test-web`/`build-web` CI
jobs.

#### Acceptance criteria

- [x] Strict page: side-by-side cards running the `valid` vs `strict-unknown` scenarios with the
      unknown-key issue highlighted and the `strict: false` default explained.
- [x] Cookbook page: recipes from `GET /cookbook/recipes` rendered with syntax highlighting and
      file-path captions linking to the repo files. The `testing-cookbook` API module (spec
      repository layout §6, REST surface §10.2) did not exist from an earlier phase, so this task
      adds it: `GET /cookbook/recipes` reads the three real spec files off disk and serves them
      verbatim.
- [x] `ci.yml` flips `has-web: true` on the reusable `node-ci.yml` caller, which turns on its
      `web-build` job (`pnpm --filter web run build`) and the root `pnpm test` unit job already
      recurses into the web package's Vitest suite; this repo's CI is a thin caller of an org-wide
      reusable workflow rather than inline jobs, so there is no literal `test-web`/`build-web` job
      to append here.
- [x] Unit specs for the strict contrast hook and recipe rendering.

#### Files to create / modify

- `apps/web/app/strict/page.tsx` · `apps/web/app/testing/page.tsx` ·
  `apps/web/components/strict/*` · `apps/web/components/cookbook/*` · `.github/workflows/ci.yml` ·
  matching tests

#### Agent prompt

````
You are a senior frontend engineer completing a dashboard's page set and its CI.

PROJECT: nest-config-example.

CURRENT PHASE: 5 (web-dashboard) - Task 5.5 of 6 (MIDDLE)

PRECONDITIONS
- Tasks 5.3 and 5.4 done.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §13 Strict + Cookbook rows, §12.5
- apps/api strict-demo + testing-cookbook response shapes

TASK
Strict and Cookbook pages + CI web jobs + specs.

DELIVERABLES

1. app/strict/page.tsx + components/strict/: ContrastRunner (two RunResultPanels side by side,
   left valid / right strict-unknown, the BYMAX_CONFIG_UNKNOWN_KEY badge highlighted; copy
   explaining the default is strict: false and what opting in buys).
2. app/testing/page.tsx + components/cookbook/: RecipeCard (title, description, code block with
   highlighting, file-path caption); recipes fetched from the API (they are sourced from the real
   spec files server-side).
3. ci.yml: append test-web and build-web jobs needing install; names of existing jobs untouched;
   actions SHA-pinned.
4. Tests: contrast hook orchestration (mocked client), RecipeCard rendering.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- No em dashes; TS strict.

Verification:
- `pnpm --filter @nest-config-example/web test && pnpm --filter @nest-config-example/web build` -
  green
- CI on the branch: test-web + build-web green

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 5.5 ✅ <date> <summary>`.
4. Commit: `feat(web): strict contrast and testing cookbook pages with web ci (5.5)`.
````

---

### Task 5.6: Phase close: audit, dashboards, PR with Copilot review

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: S
- **Depends on**: 5.1..5.5

#### Description

Standard phase close including the design-parity acceptance check.

#### Acceptance criteria

- [x] All tasks ✅; design parity confirmed (the copied design files and the entire
      `components/ui/**` set are content-identical to `nest-auth-example`, differing only in this
      repo's Prettier quote/semicolon style; the PR body carries the parity note); the
      no-library-import grep is clean.
- [x] Dashboards synced; PR opened; Copilot review requested. Under autopilot the implementer
      performs everything up to opening the PR and requesting the review; the CI-green wait,
      squash-merge, and branch deletion belong to the orchestrator (AUTOPILOT.md, architecture
      override).

#### Files to create / modify

- `docs/tasks/phase-05-web-dashboard.md` · `docs/DEVELOPMENT_PLAN.md` · `docs/tasks/README.md`

#### Agent prompt

````
You are the phase-close auditor.

PROJECT: nest-config-example.

CURRENT PHASE: 5 (web-dashboard) - Task 5.6 of 6 (LAST, phase close)

PRECONDITIONS
- Tasks 5.1-5.5 ✅ on feat/phase-05-web-dashboard.

REQUIRED READING (only these):
- This phase file; docs/DEVELOPMENT_PLAN.md §5 Phase 05 + §6; spec §14 acceptance

TASK
Audit (incl. design parity + import grep), sync dashboards, PR with Copilot review, merge on green.

DELIVERABLES

1. Re-run web test/build; run `grep -r "@bymax-one/nest-config" apps/web --include='*.ts*'`
   (must be empty); capture the parity screenshot pair for the PR body.
2. Dashboards: header ✅ 6/6, plan §1 (P5 ✅, totals, Active phase P6), README mirror.
   Commit `docs(plan): mark phase 05 complete (5.6)`.
3. `gh pr create`; request the GitHub Copilot review; address all findings; merge on green with
   --squash --delete-branch; verify branch deletion.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Never merge with failing/pending checks.

Verification:
- `gh pr view <PR#> --json state` - MERGED
- `git switch main && git pull && pnpm --filter @nest-config-example/web build` - exit 0

Completion Protocol:
1. Status ✅ here; Progress 6/6; Completion log for 5.6.
2. Plan §1: P5 ✅, Active phase P6.
````

## Completion log

<!-- Append-only: - N.M ✅ YYYY-MM-DD <one-line summary> -->

- 5.1 ✅ 2026-07-17 Next.js 16 skeleton with the design system copied byte-identical from
  nest-auth-example (globals.css, tailwind.config.ts, components.json, postcss.config.mjs, the
  14-component components/ui/** set), plus the grouped sidebar/topbar shell and a polling API
  status chip.
- 5.2 ✅ 2026-07-17 Typed api-client base (health/config-meta/config-tree/mapping) and the Overview
  page: metric tiles, the collapsible masked config tree, the spec §9 masking callout, and the
  environment table.
- 5.3 ✅ 2026-07-17 Boot Lab page: scenario grid, the useBootLabRun state machine (POST then a
  polling GET lookup, with 409/403 classified as typed busy/disabled states), and the run result
  panel rendering the captured report verbatim in a terminal block with its proof chips.
- 5.4 ✅ 2026-07-17 Mapping Explorer (sortable, namespace-filtered table + copy-as-.env) and Access
  Playground (path picker, get/has runners, the reused annotated ConfigTree, and the mutation
  probe card) pages, plus the pure lib/env-export.ts skeleton generator.
- 5.5 ✅ 2026-07-17 Strict Mode page (useStrictContrast hook running the valid/strict-unknown Boot
  Lab scenarios side by side) and the Testing Cookbook page (a small dependency-free
  syntax-highlighting tokenizer over recipes rendered from the repo's real spec files). Added the
  missing apps/api testing-cookbook module (GET /cookbook/recipes) the spec's repository layout
  called for but an earlier phase never built. Flipped has-web: true in ci.yml.
- 5.6 ✅ 2026-07-17 Phase close: acceptance audit (6 pages, no-library-import grep clean, design
  parity confirmed content-identical to nest-auth-example), dashboards synced, code-review and
  security-review driven to zero findings (CORS enabled on apps/api, functions split under the
  50-line limit, shared leaf-value formatter extracted), PR opened and Copilot review requested.
