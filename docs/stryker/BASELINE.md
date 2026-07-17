# Stryker mutation baseline

> First mutation run of the consolidated quality bar, recorded before hardening.
> Thresholds: **api `break: 100`**, **web lib tier `break: 90`** (with `lib/**`
> held to 100). Run locally with bounded concurrency; in CI the mutation job
> runs only on a push to the default branch or a manual dispatch, never on a PR.

## API — first run

- Score: **82.69%** (509 mutants over 39 mutated files).
- Killed 403, timeout 3, survived 85, errors 18.

The survivors fell into four groups:

1. **Assertion gaps** — behavioral branches with a covering test that did not
   assert the observable difference (unknown-id and unknown-path messages, the
   403 error body, the busy-error message and name, the `valueUnchanged`
   comparison, the classify-outcome precedence, the `codesEqual` mismatch
   branches, the report-extractor trims and shape guards). Closed with real
   behavioral assertions.
2. **Literal metadata** — string literals in client-facing metadata and log
   output (schema enum members, cookbook titles/descriptions, the strict-mode
   explanation, the mask placeholder, the per-code tally separator). Pinned with
   exact-value assertions.
3. **Schema constraints** — the `env.schema` bounds, enum sets, and defaults,
   plus the default-only nested `diagnostics` group. Covered with boundary and
   member tests (the nested group is tested against its object schema directly,
   since it is populated only by defaults through the source).
4. **`enableFindRelatedTests` false survivors** — with the jest runner's
   `findRelatedTests` file filter enabled, several mutants reported as survived
   even though a covering assertion existed, because the ESM (`.js`-extension)
   import graph mis-resolved the related test files. Disabling that filter (the
   suite still relies on `coverageAnalysis: perTest`) let the existing
   assertions run against those mutants.

## Equivalent mutants (documented, not counted)

See [`EQUIVALENTS.md`](./EQUIVALENTS.md) for the sanctioned equivalent mutants,
each carrying a `// Stryker disable next-line` directive at its source site.

## Web — first run

Recorded in [`HISTORY.md`](./HISTORY.md) alongside the API final score.
