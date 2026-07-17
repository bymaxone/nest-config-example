# Contributing

Thank you for your interest in `nest-config-example`. This document covers local setup, the
quality gates every change must pass, and the branch and review flow.

## Prerequisites

- Node.js `>= 24` (see `.nvmrc`)
- [pnpm](https://pnpm.io/) (see `packageManager` in `package.json`)

## Setup

```bash
pnpm install
```

`pnpm install` also registers the git hooks (`prepare: husky`) that run lint-staged on commit and
commitlint on the commit message.

## Scripts

| Script              | What it does                              |
| ------------------- | ----------------------------------------- |
| `pnpm lint`         | ESLint over the whole repository          |
| `pnpm typecheck`    | Type-checks every workspace package       |
| `pnpm format`       | Formats the repository with Prettier      |
| `pnpm format:check` | Verifies formatting without writing       |
| `pnpm test`         | Runs every workspace package's test suite |

Run `pnpm lint && pnpm typecheck && pnpm format:check && pnpm test` before opening a pull request;
this is the same set of checks CI runs.

## Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org/):
`<type>(<scope>): <subject>`. A commit-msg hook rejects non-conforming messages. To use the
project's commit template with scope guidance:

```bash
git config commit.template .gitmessage
```

Commits, pull request titles, pull request descriptions, and comments never include a
`Co-Authored-By` trailer, "Generated with" line, or any other AI-attribution marker, regardless of
how the change was produced.

## Branch and pull request flow

- One branch per unit of work, created with `git switch -c <branch-name>` (never
  `git checkout -b`).
- Open a pull request against `main`. GitHub Copilot code review is requested automatically on
  every pull request; address every finding before merging.
- Pull requests merge only once CI is green.
- `main` is protected: all changes land through a pull request, squash-merged with the source
  branch deleted.

## Code style

TypeScript is strict everywhere (no `any`, no suppression comments such as `@ts-ignore` or
`eslint-disable`). Comments are English-only and timeless: describe what the code does and why,
never which planning stage produced it.
