# Phase 7: docs-readme-audit

> **Status**: ✅ Done · **Progress**: 3 / 3 tasks · **Last updated**: 2026-07-17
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
| 7.1 | Branch + export-audit script + matrix reconciliation       | ✅     | P0       | M    | Phase 06   |
| 7.2 | README, CHANGELOG and doc polish                            | ✅     | P0       | M    | 7.1        |
| 7.3 | Phase close: audit, dashboards, PR with Copilot review     | ✅     | P0       | S    | 7.1, 7.2   |

## Tasks

### Task 7.1: Branch + export-audit script + matrix reconciliation

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: Phase 06

#### Description

`scripts/audit-library-exports.mjs`: parse the published `.d.ts` of both subpaths, word-boundary
search the `apps/` corpus, fail on any undemonstrated export; wire as `audit:exports` locally and
in CI; reconcile the §7 matrix to the audit's truth.

#### Acceptance criteria

- [x] Branch `feat/phase-07-docs-readme-audit` created with `git switch -c`.
- [x] The script extracts every exported symbol from the installed
      `@bymax-one/nest-config` declarations (both subpaths, resolved through the `exports` map),
      searches `apps/` with comments and imports stripped so only real references count, and exits
      non-zero listing missing symbols; `.audit-ignore.json` entries require a `reason`.
- [x] `audit:exports` root script + `run-export-audit: true` on the CI caller.
- [x] Spec §7 matrix reconciled: every row verified by the audit; the one non-demonstrated export
      (`BYMAX_CONFIG_OPTIONS`, row 17) carries an explicit ⛔ + reason matching `.audit-ignore.json`.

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

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: M
- **Depends on**: 7.1

#### Description

The public face: the sibling-house-style README (badges, what's inside, zero-infra quick start,
endpoints table, matrix summary, architecture diagram), the 0.1.0 changelog entry, and final doc
consistency.

#### Acceptance criteria

- [x] README: centered header + badges (CI, license, Node, pnpm, plus coverage/mutation and an HTML
      comment noting the public-URL links resolve on the visibility flip and code scanning activates
      via GitHub default setup), "What's inside"
      checklist mirroring the matrix groups, Quick Start (`pnpm install`, `pnpm dev`, no Docker),
      endpoints table, pages table, ASCII architecture (from spec §3), links to the three docs, and
      three curl journeys (a boot-lab run, the mapping table, the mutate probe) with real output.
- [x] `CHANGELOG.md` 0.1.0 entry summarizing the delivered example (Keep a Changelog format).
- [x] `CLAUDE.md`/`AGENTS.md` finalized with an everyday-commands guide; spec §21 stamped with the
      final verification (package version + date), the audit reconciliation, and the §14 design check.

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
   MIT, Node >= 24, pnpm; note in a comment that the public-URL links resolve and code scanning runs
   via GitHub default setup when the repo is public); What's inside checklist grouped like the matrix
   (schema/mapping, boot-time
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

- **Status**: ✅ Done
- **Priority**: P0
- **Size**: S
- **Depends on**: 7.1, 7.2

#### Description

The final phase close: full-repo gate re-run, dashboards to 100%, the last PR, and the
ready-to-go-public statement.

#### Acceptance criteria

- [x] Full local gate matrix green (install, lint, typecheck, format, api unit cov 100/100/100/100,
      web unit cov 100/100/100/100, api e2e, web build, audit:exports, actionlint); the Playwright
      journeys run on CI via the reusable pipeline.
- [x] Plan §1 shows 8/8 phases ✅, 38/38 tasks; matrix 100% resolved (✅ or reasoned ⛔).
- [x] PR opened with the gate evidence and the ready-for-public note; Copilot review requested.
      Merge, branch deletion, and dashboard verification are the orchestrator's step (autopilot).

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

- 7.1 ✅ 2026-07-17 Export-usage audit (`scripts/audit-library-exports.mjs` + `.audit-ignore.json`,
  `pnpm audit:exports`) parses both installed subpath declarations and proves 19/20 exports
  demonstrated under `apps/`; `BYMAX_CONFIG_OPTIONS` is the sole reasoned ignore (matrix row 17 ⛔);
  `run-export-audit: true` wired on the CI caller; spec §7 matrix reconciled and now agrees with the
  audit.
- 7.2 ✅ 2026-07-17 Public README (badges, zero-infra quick start, endpoints + pages tables, ASCII
  architecture, coverage-matrix summary, three real-output curl journeys, no em dashes); CHANGELOG
  0.1.0 entry; CLAUDE.md/AGENTS.md everyday-commands guides; spec §21 final verification, audit, and
  §14 design-system acceptance stamped; supply-chain `postcss ^8.5.10` and `qs ^6.15.2` overrides
  applied (both flagged advisories cleared). Code-scanning delivery reconciled to reality: the repo
  ships a single `ci.yml` with a visibility-gated dependency-review job and uses GitHub default setup
  for CodeQL once public (the org convention, as on the sibling example repos), so no
  `codeql.yml`/`scorecard.yml` is committed, superseding the earlier planning-doc references.
- 7.3 ✅ 2026-07-17 Full local gate matrix green; dashboards to 8/8 phases and 38/38 tasks; PR opened
  with gate evidence and the ready-for-public note, Copilot review requested (merge is the
  orchestrator's step).
