# Development Tasks: nest-config-example

> **Last updated:** 2026-07-06
> **Source roadmap:** [`../DEVELOPMENT_PLAN.md`](../DEVELOPMENT_PLAN.md) · **Spec:** [`../TECHNICAL_SPECIFICATION.md`](../TECHNICAL_SPECIFICATION.md)

Tasks live **one file per phase** in this folder (`phase-NN-<slug>.md`). Each file is
self-contained: context, rules-of-phase, reference docs, task index, tasks (each with an executable
**Agent prompt** in a four-backtick fence), and an append-only completion log.

> **Canonical status lives in the [plan's Progress dashboard](../DEVELOPMENT_PLAN.md#1-progress-dashboard).**
> This index only mirrors it: update the plan first, then this table.

## External precondition (not a phase)

`@bymax-one/nest-config` is developed in its own repository. **npm publication is deferred
(decision of 2026-07-17)**: the documented interim route is in effect and `apps/api` consumes a
`file:` link to the **built** sibling checkout (`file:../../../nest-config`, v0.1.0). Before
executing Phase 01 or anything after it, verify the build artifacts exist:

```
test -f ../nest-config/dist/index.mjs && test -f ../nest-config/dist/index.d.ts && test -f ../nest-config/dist/testing/index.mjs
```

If missing, rebuild with `pnpm --dir ../nest-config build` (path relative to this repo's root).
No phase is blocked on publication; the semver switch to `^0.1.0` is a tracked follow-up when the
package publishes. Phase 00 is never blocked.

## Phase files (folder index)

| Phase | File                                                                   | Tasks      | Status |
| ----- | ---------------------------------------------------------------------- | ---------- | ------ |
| 00    | [`phase-00-repo-foundation.md`](./phase-00-repo-foundation.md)         | 2 / 5      | 🔄     |
| 01    | [`phase-01-library-consumption.md`](./phase-01-library-consumption.md) | 0 / 4      | 📋     |
| 02    | [`phase-02-api-config-wiring.md`](./phase-02-api-config-wiring.md)     | 0 / 5      | 📋     |
| 03    | [`phase-03-boot-lab.md`](./phase-03-boot-lab.md)                       | 0 / 5      | 📋     |
| 04    | [`phase-04-access-composition.md`](./phase-04-access-composition.md)   | 0 / 5      | 📋     |
| 05    | [`phase-05-web-dashboard.md`](./phase-05-web-dashboard.md)             | 0 / 6      | 📋     |
| 06    | [`phase-06-testing-hardening.md`](./phase-06-testing-hardening.md)     | 0 / 5      | 📋     |
| 07    | [`phase-07-docs-readme-audit.md`](./phase-07-docs-readme-audit.md)     | 0 / 3      | 📋     |
|       | **Total**                                                              | **0 / 38** | 📋     |

**Status legend:** 📋 ToDo · 🔄 In Progress · 👀 Review · ✅ Done · ⛔ Blocked · 🟡 Partial
**Sizes:** XS (under 30 min) · S (30 to 90 min) · M (2 to 4 h) · L (4 to 8 h). **Priorities:** P0 blocking ·
P1 important · P2 nice-to-have (priority labels are unrelated to phase IDs).

## Execution guide for agents

Read before executing any task.

### Token economy

1. Do not load a whole phase file: `Read` your task's `### Task N.M` block with offset/limit.
2. Do not load the whole spec/plan: each task lists REQUIRED READING with exact sections; read only
   those.
3. Do not read the library's source: consume its published README and `.d.ts` only, like a real
   consumer.

### Branch and PR flow (mandatory, one PR per phase)

1. The FIRST task of each phase creates the branch: `git switch -c feat/phase-NN-<slug>`
   (never `git checkout -b`).
2. Every task commits on that branch with Conventional Commits: `<type>(<scope>): <subject> (N.M)`.
3. The LAST task of each phase (phase close) audits acceptance criteria, updates dashboards, opens
   the PR via `gh pr create`, requests the **GitHub Copilot code review**, addresses ALL findings,
   and merges only with CI green (`gh pr merge --squash --delete-branch`).
4. Never add `Co-Authored-By`, "Generated with", or any AI-attribution line to commits, PR titles,
   PR bodies, or comments.

### Execution mode

Resolve tasks in dependency order (the `Depends on` column), sequentially. After each task, apply
the self-update protocol below. A phase closes when all tasks are done, the plan's Definition of
done holds, and the phase PR is merged.

### Self-update protocol (after every task)

1. Task block Status + acceptance checkboxes.
2. Task index row + file-header Progress counter.
3. Completion log line: `- N.M ✅ YYYY-MM-DD <summary>`.
4. The [plan dashboard](../DEVELOPMENT_PLAN.md#1-progress-dashboard) row (canonical) and this
   index; recompute overall progress.
5. Conventional commit, no attribution trailers.

### Blocked / review

- Blocked: `Status: ⛔` + `> **Blocker:** ...` under the task header (for Phase 01+, name the
  failing build-artifact check verbatim); no destructive commits.
- Acceptance failing after 2 red-green cycles: `Status: 👀` + an inline note.

## Project-wide constraints (every task)

- TypeScript strict, zero `any`, zero suppression comments; functions ≤ 50 lines, files ≤ 800;
  `@fileoverview` + `@layer` header; JSDoc on exports; English-only, timeless comments.
- Tests: every `it()` carries a scenario comment; suites run sequentially with
  `maxWorkers: '50%'`; never fan out parallel test runs.
- The library is an external package: no workspace member, no `paths` alias, no imports of its
  `src/`.
- No `.gitkeep`, no empty directories, no em dashes in code or docs.
- CI must stay green from the Phase 00 PR onward; public-only jobs (CodeQL, Scorecard) are
  repo-visibility-gated, never deleted.
