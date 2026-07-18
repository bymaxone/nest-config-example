# Agent onboarding: nest-config-example

Start at [`docs/tasks/README.md`](docs/tasks/README.md): the execution guide, token economy
(read only your task's block and its required reading, never a whole planning doc), and the
self-update protocol every task must follow after completion. The canonical progress dashboard is
[`docs/DEVELOPMENT_PLAN.md`](docs/DEVELOPMENT_PLAN.md#1-progress-dashboard).

## Non-negotiable rules

- `@bymax-one/nest-config` is consumed strictly as an external package: never a workspace member,
  never a `tsconfig` `paths` alias, never an import of its `src/`. Consume its published README and
  `.d.ts` like a real downstream consumer.
- `apps/web` never imports the library at all; it only talks to `apps/api` over HTTP.
- Test suites run sequentially, one at a time, with `maxWorkers: '50%'` baked into every config.
  Never run two suites concurrently and never fan out parallel agents to run tests.
- No `.gitkeep`, no empty scaffold directories; a directory is created only when a real file needs
  it.
- English-only, timeless comments: no plan, phase, or task references in committed source or CI
  config.
- No AI-attribution trailer of any kind in commits, pull request titles, pull request bodies, or
  comments.

## Everyday commands

```bash
pnpm install                 # resolves the file:-linked ../nest-config build
pnpm dev                     # api on :3001, web on :3000 (no Docker, no datastore)
pnpm lint && pnpm typecheck && pnpm format:check
pnpm audit:exports           # export-usage contract: every library export demonstrated
pnpm --filter @nest-config-example/api run test:cov   # api unit, 100% four-metric
pnpm --filter @nest-config-example/web run test:cov   # web unit, 100% lib + components
pnpm --filter @nest-config-example/api run test:e2e   # full-route + Boot Lab spawns
```

Run test suites one at a time; never fan out parallel test runs. The library is external
(`file:../../../nest-config`): consume its `.d.ts` like a real downstream consumer, never its `src/`.
See [`README.md`](README.md) for the runnable tour and
[`docs/TECHNICAL_SPECIFICATION.md`](docs/TECHNICAL_SPECIFICATION.md) for the full contract.
