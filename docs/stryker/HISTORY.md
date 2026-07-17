# Stryker mutation history

> Append-only run log. Newest on top. Scores are recorded from a local run with
> bounded concurrency (`concurrency: 2`); the CI mutation job runs on push to the
> default branch or manual dispatch only.

## 2026-07-17 — Web lib tier at break:90 (lib 100)

- Web mutation is scoped to the logic tiers per spec §16 ("web lib-tier"):
  `lib/**` and `hooks/**`. The presentational `components/**` are validated by
  100% unit coverage plus the Playwright journeys, not mutation.
- Final: **93.78% overall, break:90 satisfied**, with `lib/**` at **100%**
  (api-client, format-config-value, highlight-code). Killed the api-client name,
  envelope-shape, header, and endpoint-path mutants; the highlight-code quote and
  tail-plain mutants; documented one equivalent (`formatConfigValue`'s explicit
  null guard, since `JSON.stringify(null)` also yields `'null'`). The
  `use-boot-lab-run` hook sits at 80% (14 survivors on query-key literals and
  poll-interval internals), within the break:90 budget.

## 2026-07-17 — API at break:100

- Full API run killed every mutant except three in `boot-lab`
  (`probe-runner.service.ts` and `report-extractor.ts`). Two were compound-`if`
  conditions Stryker's native-ESM runner failed to activate; they were split into
  simple guards and covered by dedicated tests (signal-killed-with-report,
  non-numeric issueCount, deterministic elapsed-time via a pinned clock). One is a
  documented equivalent (`isIssueCode`'s redundant type guard). Re-verified on the
  two affected files: **100.00% (0 survivors), break:100 satisfied.**
