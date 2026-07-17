# Stryker mutation history

> Append-only run log. Newest on top. Scores are recorded from a local run with
> bounded concurrency (`concurrency: 2`); the CI mutation job runs on push to the
> default branch or manual dispatch only.

## 2026-07-17 — API at break:100

- Full API run killed every mutant except three in `boot-lab`
  (`probe-runner.service.ts` and `report-extractor.ts`). Two were compound-`if`
  conditions Stryker's native-ESM runner failed to activate; they were split into
  simple guards and covered by dedicated tests (signal-killed-with-report,
  non-numeric issueCount, deterministic elapsed-time via a pinned clock). One is a
  documented equivalent (`isIssueCode`'s redundant type guard). Re-verified on the
  two affected files: **100.00% (0 survivors), break:100 satisfied.**
