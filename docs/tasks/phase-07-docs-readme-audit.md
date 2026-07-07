# Phase 7: docs-readme-audit

> **Status**: 📋 ToDo · **Progress**: 0 / 3 tasks · **Last updated**: 2026-07-06
> **Source roadmap**: [`../DEVELOPMENT_PLAN.md`](../DEVELOPMENT_PLAN.md) §5 (Phase 07)
> **Source spec**: [`../TECHNICAL_SPECIFICATION.md`](../TECHNICAL_SPECIFICATION.md) §7, §20, §21

## Context

Everything is built and proven (Phases 00..06). This phase ships the public face: the polished
README in the sibling house style, the CI-enforceable export audit proving every library symbol is
demonstrated, the changelog, and the final coverage-matrix flip. After this phase the repository is
ready for the visibility change to public (the gated workflows activate on their own).

## Rules-of-phase

1. The export audit parses the **installed package's** declaration files; the matrix and the audit
   must agree (an ignored export needs a reason in `.audit-ignore.json` AND a ⛔ matrix row).
2. README claims nothing the repo does not do; every command in it is copy-paste runnable.
3. No em dashes anywhere; public-grade language only.

## Reference docs

- Spec §7 (matrix), §20 (references), §21 (document status); plan §5 Phase 07.

## Task index

| ID  | Task                                                    | Status | Priority | Size | Depends on |
| --- | --------------------------------------------------------- | ------ | -------- | ---- | ---------- |
| 7.1 | Branch + export-audit script + matrix reconciliation       | 📋     | P0       | M    | Phase 06   |
| 7.2 | README, CHANGELOG and doc polish                            | 📋     | P0       | M    | 7.1        |
| 7.3 | Phase close: audit, dashboards, PR with Copilot review     | 📋     | P0       | S    | 7.1, 7.2   |

## Tasks

### Task 7.1: Branch + export-audit script + matrix reconciliation

- **Status**: 📋 ToDo
- **Priority**: P0
- **Size**: M
- **Depends on**: Phase 06

#### Description

`scripts/audit-library-exports.mjs`: parse the published `.d.ts` of both subpaths, word-boundary
search the `apps/` corpus, fail on any undemonstrated export; wire as `audit:exports` locally and
in CI; reconcile the §7 matrix to the audit's truth.

#### Acceptance criteria

- [ ] Branch `feat/phase-07-docs-readme-audit` created with `git switch -c`.
- [ ] The script extracts every exported symbol from
      `node_modules/@bymax-one/nest-config/dist/**/*.d.ts` (both subpaths), searches `apps/`
      excluding tests-only usage flags where the matrix demands runtime demonstration, and exits
      non-zero listing missing symbols; `.audit-ignore.json` entries require a `reason`.
- [ ] `audit:exports` root script + an appended CI job.
- [ ] Spec §7 matrix reconciled: every row's status verified by the audit or carrying an explicit
      ⛔ + reason.

#### Files to create / modify

- `scripts/audit-library-exports.mjs` · `.audit-ignore.json` · `package.json` ·
  `.github/workflows/ci.yml` · `docs/TECHNICAL_SPECIFICATION.md`

#### Agent prompt

````
You are a senior tooling engineer writing a zero-dependency export-usage audit.

PROJECT: nest-config-example.

CURRENT PHASE: 7 (docs-readme-audit) - Task 7.1 of 3 (FIRST)

PRECONDITIONS
- Phase 06 merged; the full test bar is green on main.

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §7 (matrix) and §4 (inventory)
- node_modules/@bymax-one/nest-config/package.json (exports map -> d.ts paths)

TASK
Build the audit, wire it, reconcile the matrix.

DELIVERABLES

1. Branch: `git switch -c feat/phase-07-docs-readme-audit`.
2. scripts/audit-library-exports.mjs: node:fs/node:path only; resolve the d.ts entry for each
   subpath from the package's exports map; extract exported identifiers (export declarations and
   export { ... } lists); word-boundary search apps/**/*.ts{,x} (excluding dist, node_modules);
   report a table (symbol, subpath, found-in count); exit 1 listing any symbol absent and not in
   .audit-ignore.json (entries: { symbol, reason }).
3. Root script "audit:exports"; ci.yml appends an `export-audit` job needing install.
4. Reconcile spec §7: run the audit, flip every remaining row to its true state; any intentional
   non-demonstration becomes ⛔ with the same reason as the ignore file.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Zero third-party deps in the script (supply-chain rule for CI-path tooling); no em dashes.

Verification:
- `pnpm audit:exports` - exit 0 with the full table
- CI on the branch: export-audit green

Completion Protocol:
1. Status ✅ here (block + index); tick checkboxes; bump Progress.
2. Plan §1 P7 row 🔄 + tasks/README mirror.
3. Completion log: `- 7.1 ✅ <date> <summary>`.
4. Commit: `chore(repo): library export-usage audit wired to ci (7.1)`.
````

---

### Task 7.2: README, CHANGELOG and doc polish

- **Status**: 📋 ToDo
- **Priority**: P0
- **Size**: M
- **Depends on**: 7.1

#### Description

The public face: the sibling-house-style README (badges, what's inside, zero-infra quick start,
endpoints table, matrix summary, architecture diagram), the 0.1.0 changelog entry, and final doc
consistency.

#### Acceptance criteria

- [ ] README: centered header + badges (CI, license, Node, pnpm; coverage/security badges noted as
      activating when public), "What's inside" checklist mirroring the matrix groups, Quick Start
      (`pnpm install`, `cp .env.example`, `pnpm dev`, no Docker), endpoints table, pages table,
      ASCII architecture (from spec §3), links to the three docs, curl journeys (a boot-lab run,
      the mapping table, the mutate probe).
- [ ] `CHANGELOG.md` 0.1.0 entry summarizing the delivered example.
- [ ] `CLAUDE.md`/`AGENTS.md` updated from stubs to the real execution guides; spec §21 stamped
      with the final verification date.

#### Files to create / modify

- `README.md` · `CHANGELOG.md` · `CLAUDE.md` · `AGENTS.md` · `docs/TECHNICAL_SPECIFICATION.md` (§21)

#### Agent prompt

````
You are a senior technical writer shipping a reference repository's public documentation.

PROJECT: nest-config-example.

CURRENT PHASE: 7 (docs-readme-audit) - Task 7.2 of 3 (MIDDLE)

PRECONDITIONS
- Task 7.1 done (audit green; matrix final).

REQUIRED READING (only these):
- docs/TECHNICAL_SPECIFICATION.md §1..§3, §7 (for the summary), §13
- The sibling nest-cache-example README (house style, read-only)

TASK
Write the final README, changelog entry, and agent guides.

DELIVERABLES

1. README.md in the sibling house style: centered title + one-line mission; badge row (CI status,
   MIT, Node >= 24, pnpm; note in a comment that coverage/scorecard badges activate when the repo
   is public); What's inside checklist grouped like the matrix (schema/mapping, boot-time
   validation, typed access, DI composition, strict mode, testing subpath); Quick Start with the
   zero-infrastructure emphasis; the endpoints and pages tables; the ASCII architecture; three
   documented curl journeys with expected output excerpts (value-free reports); links to the spec,
   plan, and tasks.
2. CHANGELOG.md: 0.1.0 entry (Keep a Changelog format).
3. CLAUDE.md / AGENTS.md: finalized agent onboarding (execution guide pointer, external-package
   rule, sequential tests, the no-attribution rule).
4. Spec §21: final verification stamp (package version + date).

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Every command copy-paste runnable; no em dashes; public-grade only.

Verification:
- `pnpm format:check` - exit 0
- README links resolve; the three curl journeys work against a running stack

Completion Protocol:
1. Status ✅ here; checkboxes; Progress.
2. Plan §1 + tasks/README mirrors.
3. Completion log: `- 7.2 ✅ <date> <summary>`.
4. Commit: `docs(repo): final readme, changelog and agent guides (7.2)`.
````

---

### Task 7.3: Phase close: audit, dashboards, PR with Copilot review

- **Status**: 📋 ToDo
- **Priority**: P0
- **Size**: S
- **Depends on**: 7.1, 7.2

#### Description

The final phase close: full-repo gate re-run, dashboards to 100%, the last PR, and the
ready-to-go-public statement.

#### Acceptance criteria

- [ ] Full gate matrix green from a clean checkout (install, lint, typecheck, unit cov, e2e, web
      build, journeys, audit:exports).
- [ ] Plan §1 shows 8/8 phases ✅, 38/38 tasks; matrix 100% resolved (✅ or reasoned ⛔).
- [ ] PR opened; Copilot review requested and findings addressed; CI green; squash-merged with
      branch deletion; a final note in the PR states the repo is ready for the public visibility
      flip (gated workflows will activate without edits).

#### Files to create / modify

- `docs/tasks/phase-07-docs-readme-audit.md` · `docs/DEVELOPMENT_PLAN.md` · `docs/tasks/README.md`

#### Agent prompt

````
You are the final phase-close auditor.

PROJECT: nest-config-example.

CURRENT PHASE: 7 (docs-readme-audit) - Task 7.3 of 3 (LAST, phase close, final phase)

PRECONDITIONS
- Tasks 7.1-7.2 ✅ on feat/phase-07-docs-readme-audit.

REQUIRED READING (only these):
- This phase file; docs/DEVELOPMENT_PLAN.md §6; the plan §1 dashboard

TASK
Full-repo audit, dashboards to completion, final PR with Copilot review, merge on green.

DELIVERABLES

1. Clean-checkout gate run: pnpm install, lint, typecheck, -r test:cov, api test:e2e, web build,
   journeys, audit:exports; record all results in the PR body.
2. Dashboards: header ✅ 3/3; plan §1: P7 ✅, 8/8 phases, 38/38 tasks, Active phase none
   (complete), Blockers none. Commit `docs(plan): mark phase 07 complete, plan done (7.3)`.
3. `gh pr create` (body includes the gate evidence and the ready-for-public note). Request the
   GitHub Copilot review; address all findings; merge on green with --squash --delete-branch;
   verify branch deletion.

Constraints:
- Never add Co-Authored-By, 'Generated with', or any AI-attribution line to commits, PR titles,
  PR bodies, or comments.
- Never merge with failing/pending checks.

Verification:
- `gh pr view <PR#> --json state` - MERGED
- `git switch main && git pull && pnpm audit:exports` - exit 0

Completion Protocol:
1. Status ✅ here; Progress 3/3; Completion log for 7.3.
2. Plan §1: 100%; report completion.
````

## Completion log

<!-- Append-only: - N.M ✅ YYYY-MM-DD <one-line summary> -->
