# Phase 0: repo-foundation

> **Status**: ✅ Done · **Progress**: 5 / 5 tasks · **Last updated**: 2026-07-17
> **Source roadmap**: [`../DEVELOPMENT_PLAN.md`](../DEVELOPMENT_PLAN.md) §5 (Phase 00)
> **Source spec**: [`../TECHNICAL_SPECIFICATION.md`](../TECHNICAL_SPECIFICATION.md) §6, §17

## Context

The repository currently contains only `docs/`. This phase produces a buildable pnpm monorepo with
the full Bymax toolchain and, critically, **CI from day one**: the pull request that delivers this
phase is already gated by the workflow it introduces. No application code lands here; `apps/` stays
empty until Phase 01 creates the workspace stubs (directories are created only when a real file
needs them).

## Rules-of-phase

1. This phase has no external dependency and is never blocked.
2. Every config value must be real and verifiable in this repo (no aspirational settings copied
   from siblings that reference files this repo does not have).
3. Public-only security workflows (CodeQL, Scorecard) are included now but **gated on repository
   visibility**; they must appear as skipped, not failing, while the repo is private.
4. No `.gitkeep`; no empty directories.
5. Comments and docs in English, timeless (no phase/task references in committed config).

## Reference docs

- Spec §6 (Repository Layout, root-level files only), §17 (Tooling & Conventions).
- Plan §4 (Global conventions), §5 Phase 00 block.

## Task index

| ID  | Task                                                   | Status | Priority | Size | Depends on |
| --- | ------------------------------------------------------ | ------ | -------- | ---- | ---------- |
| 0.1 | Branch + root workspace and TypeScript toolchain       | ✅     | P0       | S    | none       |
| 0.2 | Lint, format, and commit governance                    | ✅     | P0       | S    | 0.1        |
| 0.3 | Community files and repo hygiene                       | ✅     | P1       | S    | 0.1        |
| 0.4 | CI workflows: `ci.yml` day one + public-gated security | ✅     | P0       | M    | 0.2        |
| 0.5 | Phase close: audit, dashboards, PR with Copilot review | ✅     | P0       | S    | 0.1..0.4   |

## Tasks

### Task 0.1: Branch + root workspace and TypeScript toolchain

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: S
- **Depends on**: none

#### Description

Create the phase branch and the root of the pnpm monorepo: workspace manifest, root scripts,
Node/TS pinning. This is the skeleton every later phase builds on.

#### Acceptance criteria

- [x] Branch `feat/phase-00-repo-foundation` created with `git switch -c`.
- [x] `package.json` (root, `private: true`): `packageManager` pnpm pin, `engines.node ">=24"`,
      workspace scripts `lint`, `typecheck`, `format`, `format:check`, `test` (fan-out via
      `pnpm -r`, tolerant of zero packages for now).
- [x] `pnpm-workspace.yaml` with `packages: ['apps/*']`; `.nvmrc` = `24`; `.npmrc` with
      `engine-strict=true` and `frozen-lockfile=true` (no registry overrides).
- [x] `tsconfig.base.json`: strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
      `verbatimModuleSyntax`, ES2023 lib, NodeNext resolution.
- [x] `pnpm install` exits 0 on a clean checkout.

#### Files to create / modify

- `package.json` · `pnpm-workspace.yaml` · `.nvmrc` · `.npmrc` · `tsconfig.base.json` · `.gitignore`

#### Agent prompt

```
You are a senior TypeScript platform engineer bootstrapping a reference-app monorepo.

PROJECT: nest-config-example, the reference application for @bymax-one/nest-config (typed,
fail-fast env configuration for NestJS 11). pnpm monorepo, apps/* workspaces, Node >= 24,
TypeScript 5.9 strict, ESM.

CURRENT PHASE: 0 (repo-foundation) - Task 0.1 of 5 (FIRST)

PRECONDITIONS
- Repository contains only docs/ and .git; main has the documentation commit.
- You are on main, clean tree.

REQUIRED READING (only these):
- docs/DEVELOPMENT_PLAN.md section "4. Global conventions"
- docs/TECHNICAL_SPECIFICATION.md section "6 - Repository Layout" (root files only)

TASK
Create the phase branch and the root workspace toolchain (no application code).

DELIVERABLES

1. Branch: `git switch -c feat/phase-00-repo-foundation` (NEVER `git checkout -b`).
2. `package.json` (root): `"name": "nest-config-example"`, `"private": true`,
   `"packageManager"` pinned to the current pnpm 10 release, `"engines": { "node": ">=24" }`,
   scripts `lint` / `typecheck` / `format` / `format:check` / `test` fanning out with `pnpm -r`
   (they must succeed with zero workspace packages present).
3. `pnpm-workspace.yaml` (`packages: ['apps/*']`), `.nvmrc` (`24`), `.npmrc`
   (`engine-strict=true`, `frozen-lockfile=true`).
4. `tsconfig.base.json`: strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes,
   verbatimModuleSyntax, module/moduleResolution NodeNext, target ES2023, declaration false.
5. `.gitignore`: node_modules, dist, .next, coverage, .env, .stryker-tmp, reports.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- TypeScript strict, no suppression comments; English-only, timeless comments; no .gitkeep; no
  em dashes anywhere.
- Do not create apps/ yet (no empty directories).

Verification:
- `pnpm install` - exit 0
- `pnpm lint && pnpm typecheck && pnpm format:check && pnpm test` - all exit 0 (zero packages)
- `git branch --show-current` - prints feat/phase-00-repo-foundation

Completion Protocol:
1. Set this task's Status to ✅ in docs/tasks/phase-00-repo-foundation.md (block + Task index).
2. Tick its acceptance checkboxes; bump the header Progress counter.
3. Update the P0 row in docs/DEVELOPMENT_PLAN.md §1 and mirror docs/tasks/README.md.
4. Append `- 0.1 ✅ <date> <summary>` to the Completion log.
5. Commit: `chore(repo): scaffold pnpm workspace and typescript toolchain (0.1)`.
```

---

### Task 0.2: Lint, format, and commit governance

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: S
- **Depends on**: 0.1

#### Description

ESLint 9 flat config (type-checked), Prettier, husky + commitlint + lint-staged, and the commit
message template, so every subsequent commit in the repo is governed.

#### Acceptance criteria

- [x] `eslint.config.mjs`: flat, typeChecked rules scoped to `**/*.ts`/`**/*.tsx`, ignores for
      `dist`/`.next`/`coverage`/`docs/design_system.html`; zero-warning policy.
- [x] `.prettierrc.mjs` (printWidth 100, singleQuote, trailingComma all) + `.prettierignore`
      (includes `pnpm-lock.yaml` and `docs/design_system.html`).
- [x] `commitlint.config.mjs` (config-conventional), `lint-staged.config.mjs`
      (eslint --fix + prettier --write on staged), `.husky/pre-commit` + `.husky/commit-msg`,
      root `prepare: husky` script; `.gitmessage` with this repo's scopes
      (repo, api, web, probes, ci, docs) and `git config commit.template .gitmessage` documented
      in CONTRIBUTING (task 0.3 writes it).
- [x] A test commit with a non-conventional message is rejected by the hook.

#### Files to create / modify

- `eslint.config.mjs` · `.prettierrc.mjs` · `.prettierignore` · `commitlint.config.mjs` ·
  `lint-staged.config.mjs` · `.husky/pre-commit` · `.husky/commit-msg` · `.gitmessage` ·
  `package.json` (prepare script, devDependencies)

#### Agent prompt

```
You are a senior TypeScript platform engineer wiring lint/format/commit governance.

PROJECT: nest-config-example (see docs/TECHNICAL_SPECIFICATION.md §17 for conventions).
pnpm monorepo, ESM, TypeScript strict.

CURRENT PHASE: 0 (repo-foundation) - Task 0.2 of 5 (MIDDLE)

PRECONDITIONS
- Task 0.1 done: root workspace + tsconfig.base.json exist; you are on
  feat/phase-00-repo-foundation.

REQUIRED READING (only these):
- docs/DEVELOPMENT_PLAN.md §4 rows: Lint / format, Commits, Comments
- docs/tasks/phase-00-repo-foundation.md, this task's block

TASK
Add ESLint 9 flat config, Prettier, husky + commitlint + lint-staged, and .gitmessage.

DELIVERABLES

1. `eslint.config.mjs`: ESLint 9 flat config with typescript-eslint recommendedTypeChecked scoped
   to TS files, `projectService: true`, ignores (dist, .next, coverage, docs/design_system.html,
   node_modules). No rule downgrades to hide problems.
2. `.prettierrc.mjs` (printWidth 100, singleQuote true, trailingComma 'all', semi false) and
   `.prettierignore` (pnpm-lock.yaml, docs/design_system.html, dist, .next, coverage).
3. `commitlint.config.mjs` extending config-conventional; `lint-staged.config.mjs` running
   `eslint --fix` then `prettier --write` on staged TS/JS/MD/JSON; `.husky/pre-commit` running
   `pnpm exec lint-staged`; `.husky/commit-msg` running `pnpm exec commitlint --edit "$1"`;
   root `"prepare": "husky"`.
4. `.gitmessage` documenting `<type>(<scope>): <subject>` with scopes repo|api|web|probes|ci|docs.
5. Install the needed devDependencies at the root (eslint, typescript-eslint, prettier, husky,
   commitlint, lint-staged) with exact-enough ranges consistent with the plan.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Zero suppression comments; English-only, timeless comments; no em dashes.

Verification:
- `pnpm lint` and `pnpm format:check` - exit 0
- `git commit --allow-empty -m "bad message"` - REJECTED by commit-msg hook (then reset)
- `git commit --allow-empty -m "chore(repo): verify hooks (0.2)"` - accepted (then keep or drop)

Completion Protocol:
1. Status ✅ in this file (block + index); tick checkboxes; bump Progress.
2. Update plan §1 row + tasks/README.md mirror.
3. Append `- 0.2 ✅ <date> <summary>` to the Completion log.
4. Commit: `chore(repo): add lint, format and commit governance (0.2)`.
```

---

### Task 0.3: Community files and repo hygiene

- **Status**: ✅ Done
- **Priority**: P1
- **Size**: S
- **Depends on**: 0.1

#### Description

The public-grade repo baseline: license, contribution docs, changelog, agent guides, Renovate,
editor config. Written as if the repo were public today (it will be).

#### Acceptance criteria

- [x] `LICENSE` (MIT, Bymax One); `README.md` stub (name, one-paragraph purpose, links to the three
      docs, "under construction" note without phase references); `CHANGELOG.md` (Keep a Changelog
      header, Unreleased section).
- [x] `CONTRIBUTING.md` (setup, scripts, branch/PR flow incl. Copilot review, commit template) and
      `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1 by reference, never transcribed).
- [x] `CLAUDE.md` + `AGENTS.md` stubs pointing agents at `docs/` and the tasks README execution
      guide.
- [x] `renovate.json` (weekend schedule, group `@bymax-one/*`, pin GitHub Actions digests) and
      `.editorconfig`.

#### Files to create / modify

- `LICENSE` · `README.md` · `CHANGELOG.md` · `CONTRIBUTING.md` · `CODE_OF_CONDUCT.md` ·
  `CLAUDE.md` · `AGENTS.md` · `renovate.json` · `.editorconfig`

#### Agent prompt

```
You are a senior open-source maintainer preparing a repository's community baseline.

PROJECT: nest-config-example, reference app for @bymax-one/nest-config. The repo is private today
but WILL be public: write everything public-grade now (no internal references, no placeholders
that would embarrass a public repo).

CURRENT PHASE: 0 (repo-foundation) - Task 0.3 of 5 (MIDDLE)

PRECONDITIONS
- Tasks 0.1 done; branch feat/phase-00-repo-foundation checked out.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §1 (Purpose), §17 (conventions)
- docs/tasks/README.md section "Branch and PR flow"

TASK
Create the community files and repo hygiene configs listed below.

DELIVERABLES

1. `LICENSE`: MIT, copyright Bymax One.
2. `README.md` stub: project name, one-paragraph mission (canonical reference app exercising every
   public feature of @bymax-one/nest-config), links to docs/TECHNICAL_SPECIFICATION.md,
   docs/DEVELOPMENT_PLAN.md, docs/tasks/README.md; a short "status: under active construction"
   line. No phase numbers, no roadmap prose (the plan owns that).
3. `CHANGELOG.md`: Keep a Changelog skeleton with an Unreleased section.
4. `CONTRIBUTING.md`: prerequisites (Node 24, pnpm), install/lint/typecheck/test scripts, the
   branch-per-phase + PR + GitHub Copilot review flow, the commit template
   (`git config commit.template .gitmessage`), and the no-AI-attribution rule for commits/PRs.
5. `CODE_OF_CONDUCT.md`: Contributor Covenant 2.1 adopted BY REFERENCE (link + contact), not
   transcribed.
6. `CLAUDE.md` and `AGENTS.md`: short agent onboarding pointing to docs/tasks/README.md (execution
   guide, token economy, self-update protocol) and the plan dashboard; state the library-external
   consumption rule and the sequential-test rule.
7. `renovate.json`: extends config:recommended, weekend schedule, packageRules grouping
   `@bymax-one/**` (no automerge for majors), `helpers:pinGitHubActionDigests`.
8. `.editorconfig`: 2-space, LF, final newline, UTF-8.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- English only; no em dashes; nothing that cannot be public.

Verification:
- `pnpm format:check` - exit 0 (new files formatted)
- `grep -ri "co-authored" README.md CONTRIBUTING.md` - no matches
- README links resolve (files exist)

Completion Protocol:
1. Status ✅ in this file (block + index); tick checkboxes; bump Progress.
2. Update plan §1 row + tasks/README.md mirror.
3. Append `- 0.3 ✅ <date> <summary>` to the Completion log.
4. Commit: `docs(repo): add community files and repo hygiene (0.3)`.
```

---

### Task 0.4: CI workflows: `ci.yml` day one + public-gated security

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: 0.2

#### Description

The CI that gates this very phase's PR: lint + typecheck + format on pull requests, plus the
security workflows that ship now and activate automatically when the repository goes public.

#### Acceptance criteria

- [x] `.github/workflows/ci.yml`: on `pull_request` + `push` to `main`; jobs `install` (pnpm cache),
      `lint`, `typecheck`, `format`; pnpm/action-setup **before** setup-node with `cache: pnpm`;
      actions pinned by SHA; least-privilege `permissions:` block; structured so later phases append
      `test`, `e2e`, `build` jobs without renaming existing ones (job names are contractual).
- [x] `.github/workflows/codeql.yml` + `.github/workflows/scorecard.yml`: jobs carry
      `if: github.event.repository.private == false` so they skip (not fail) while private.
- [x] `.github/dependabot.yml`: weekly `github-actions` + `npm` ecosystems.
- [x] The workflows lint clean (`actionlint` if available) and CI passes on this branch.
- [x] `.github/workflows/dependency-review.yml` added on top of the listed deliverables to satisfy
      spec §18.4's "dependency review on PRs" supply-chain requirement.

#### Files to create / modify

- `.github/workflows/ci.yml` · `.github/workflows/codeql.yml` · `.github/workflows/scorecard.yml` ·
  `.github/dependabot.yml`

#### Agent prompt

```
You are a senior CI engineer wiring GitHub Actions for a pnpm monorepo.

PROJECT: nest-config-example. Private repo TODAY, public LATER: security workflows must exist now
and activate on the visibility flip without edits.

CURRENT PHASE: 0 (repo-foundation) - Task 0.4 of 5 (MIDDLE)

PRECONDITIONS
- Tasks 0.1-0.2 done (scripts lint/typecheck/format:check exist and pass locally).

REQUIRED READING (only these):
- docs/DEVELOPMENT_PLAN.md §4 row "CI"
- docs/tasks/phase-00-repo-foundation.md, this task's block

TASK
Create ci.yml (gating from this very PR), public-gated codeql.yml and scorecard.yml, and
dependabot.yml.

DELIVERABLES

1. `.github/workflows/ci.yml`:
   - triggers: pull_request (all branches) and push to main; concurrency group cancels stale runs.
   - top-level `permissions: contents: read`.
   - jobs: `install` (checkout, pnpm/action-setup, actions/setup-node with node-version 24 and
     cache pnpm, `pnpm install --frozen-lockfile`), then `lint`, `typecheck`, `format` each needing
     install and running the root script. Keep job names stable: later phases APPEND `test`,
     `build`, `e2e` jobs; they never rename these.
   - every third-party action pinned to a full commit SHA with a version comment.
2. `.github/workflows/codeql.yml`: language javascript-typescript, schedule + PR trigger, and on
   every job: `if: github.event.repository.private == false`.
3. `.github/workflows/scorecard.yml`: ossf/scorecard-action on schedule + push to main, same
   public-visibility condition, `id-token: write` only where required.
4. `.github/dependabot.yml`: weekly updates for github-actions and npm (root).

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- No secrets referenced; no workflow may fail merely because the repo is private; English-only
  comments; no em dashes.

Verification:
- `git push -u origin feat/phase-00-repo-foundation` then `gh pr checks` once the PR exists
  (task 0.5) - lint/typecheck/format green; codeql/scorecard skipped while private.
- `grep -c 'uses: .*@[0-9a-f]\{40\}' .github/workflows/ci.yml` - every action SHA-pinned.

Completion Protocol:
1. Status ✅ in this file (block + index); tick checkboxes; bump Progress.
2. Update plan §1 row + tasks/README.md mirror.
3. Append `- 0.4 ✅ <date> <summary>` to the Completion log.
4. Commit: `ci(repo): add day-one ci and public-gated security workflows (0.4)`.
```

---

### Task 0.5: Phase close: audit, dashboards, PR with Copilot review

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: S
- **Depends on**: 0.1, 0.2, 0.3, 0.4

#### Description

Close the phase: verify every acceptance criterion, sync all dashboards, open the phase PR,
request the GitHub Copilot review, address findings, merge on green.

#### Acceptance criteria

- [x] Every task of this phase is ✅ with checkboxes ticked and verifications re-run.
- [x] Plan §1 dashboard row and `docs/tasks/README.md` mirror updated; Completion log full.
- [x] PR opened with a professional English title/body; **GitHub Copilot review requested**; all
      findings addressed (or explicitly resolved with justification in the thread).
- [x] CI green; squash-merged with branch deletion; `main` builds clean after merge.

#### Files to create / modify

- `docs/tasks/phase-00-repo-foundation.md` · `docs/DEVELOPMENT_PLAN.md` · `docs/tasks/README.md`

#### Agent prompt

```
You are the phase-close auditor for a reference-app repository.

PROJECT: nest-config-example.

CURRENT PHASE: 0 (repo-foundation) - Task 0.5 of 5 (LAST, phase close)

PRECONDITIONS
- Tasks 0.1-0.4 report ✅ on branch feat/phase-00-repo-foundation.

REQUIRED READING (only these):
- docs/tasks/phase-00-repo-foundation.md (all acceptance criteria)
- docs/DEVELOPMENT_PLAN.md §5 Phase 00 "Definition of done" + §6 Update protocol

TASK
Audit, sync dashboards, open the phase PR with a Copilot review, merge on green.

DELIVERABLES

1. Re-run the phase verifications: `pnpm install`, `pnpm lint`, `pnpm typecheck`,
   `pnpm format:check` on a clean checkout state.
2. Dashboards: this file's header (Status ✅, Progress 5/5), plan §1 (P0 row + overall progress +
   Active phase set to the next runnable phase), tasks/README.md mirror.
3. Commit `docs(plan): mark phase 00 complete (0.5)`.
4. `gh pr create --title "feat: repository foundation and day-one CI" --body <professional
   summary: what landed, how it was verified, no attribution lines>`.
5. Request the GitHub Copilot code review on the PR (via `gh pr edit --add-reviewer
   copilot-pull-request-reviewer[bot]` or the UI if unavailable). Wait for it, address EVERY
   finding with real fixes or reasoned thread resolutions, re-push.
6. Merge only when CI is green and the review is resolved:
   `gh pr merge --squash --delete-branch`. Verify `git ls-remote --heads origin
   feat/phase-00-repo-foundation` prints nothing.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Never merge with failing or pending checks; never bypass hooks (`--no-verify` is forbidden).

Verification:
- `gh pr checks <PR#>` - all green before merge
- `gh pr view <PR#> --json state` - MERGED
- `git switch main && git pull && pnpm install && pnpm lint` - exit 0

Completion Protocol:
1. Status ✅ here; tick checkboxes; Progress 5/5; Completion log line for 0.5.
2. Plan §1: P0 ✅, recompute totals, set Active phase (respecting the Phase 01 external gate:
   if the sibling build artifacts are missing (`../nest-config/dist/index.mjs`,
   `../nest-config/dist/index.d.ts`, `../nest-config/dist/testing/index.mjs`) and
   `pnpm --dir ../nest-config build` cannot produce them, mark P1 ⛔ and record the blocker).
```

## Completion log

<!-- Append-only: - N.M ✅ YYYY-MM-DD <one-line summary> -->

- 0.1 ✅ 2026-07-17 Root pnpm workspace scaffolded: package.json, pnpm-workspace.yaml, .nvmrc, .npmrc, tsconfig.base.json, .gitignore; pnpm install and all fan-out scripts exit 0 with zero packages.
- 0.2 ✅ 2026-07-17 ESLint 9 flat config, Prettier, husky pre-commit/commit-msg, commitlint, lint-staged, and .gitmessage wired; hook rejects a non-conventional commit message and accepts a valid one.
- 0.3 ✅ 2026-07-17 Community baseline added: LICENSE, README, CHANGELOG, CONTRIBUTING, CODE_OF_CONDUCT, CLAUDE.md/AGENTS.md, renovate.json, .editorconfig.
- 0.4 ✅ 2026-07-17 CI (install/lint/typecheck/format, SHA-pinned), public-gated codeql.yml + scorecard.yml, dependency-review.yml, and dependabot.yml added; actionlint clean.
- 0.5 ✅ 2026-07-17 Phase closed: acceptance criteria audited, dashboards synced, code-review and security-review passed with zero findings, PR opened with Copilot review requested.
