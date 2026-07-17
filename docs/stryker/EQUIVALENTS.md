# Sanctioned equivalent mutants

> Mutants that cannot change observable behavior, so no test can kill them. Each
> carries a `// Stryker disable next-line <Mutator>: <reason>` directive at its
> source site with the same reasoning summarized here. Every other mutant is
> killed by a behavioral test.

| Source | Line intent | Mutators | Why equivalent |
| ------ | ----------- | -------- | -------------- |
| `src/boot-lab/node-probe-spawner.ts` | settle guard (`if (isSettled) return`) | `ConditionalExpression` | A failed spawn emits both `error` and `close`, so `finish` runs twice; the guard only prevents a second `resolve`, which a promise already ignores. |
| `src/boot-lab/node-probe-spawner.ts` | `isSettled = true` | `BooleanLiteral` | Same guard: never marking settled only allows a second, ignored `resolve`. |
| `src/boot-lab/node-probe-spawner.ts` | `child.stdout?.setEncoding('utf8')` | all | A piped child always exposes stdout, and an empty encoding falls back to buffer chunks that concatenate to the same string; dropping the call leaves buffer mode, also identical. |
| `src/boot-lab/node-probe-spawner.ts` | `child.stderr?.setEncoding('utf8')` | all | Same as stdout above. |
| `src/boot-lab/node-probe-spawner.ts` | `child.stdout?.on('data', ...)` | `OptionalChaining` | The piped stdout stream is always present, so the null-guard branch is never taken (the `.on` call itself is exercised by the capture tests). |
| `src/boot-lab/node-probe-spawner.ts` | `child.stderr?.on('data', ...)` | `OptionalChaining` | Same as stdout above. |
| `src/mapping/mapping.service.ts` | `z.toJSONSchema(envSchema, { unrepresentable: 'any' })` | `ObjectLiteral`, `StringLiteral` | The `envSchema` is fully JSON-representable, so the unrepresentable-handling option is inert; the default and `'any'` produce identical output. It is a forward-looking safeguard. |
| `src/boot-lab/report-extractor.ts` | `isIssueCode`'s `typeof value === 'string'` guard | `ConditionalExpression` | The guard exists only to narrow `unknown` to `string` for `.includes`; at runtime it is redundant, since a string array's `includes` can never match a non-string, so dropping it yields identical results. |
| `apps/web/lib/format-config-value.ts` | the explicit `if (value === null) return 'null'` guard | `ConditionalExpression` | A readability shortcut: `JSON.stringify(null)` already returns `'null'`, so null falls through to the stringify branch with the identical result. |

## Detection note

Compound boolean conditions inside a single `if` (`A && B`, `A || B`) were split
into separate simple guards in `classifyOutcome` and `parseHookLine`. Under the
native-ESM jest runner, the whole-condition mutant on a compound `if` was not
reliably activated by Stryker, so it reported as an undetectable survivor even
though applying it by hand failed a test. Splitting the conditions makes every
mutant a simple, activatable guard, killed by a dedicated behavioral test.
