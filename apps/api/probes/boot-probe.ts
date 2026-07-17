/**
 * @fileoverview The Boot Lab probe entrypoint: a minimal NestJS bootstrap that
 * registers the config module for one statically defined scenario and exits.
 * A valid scenario resolves and the process exits zero without binding a port;
 * an invalid one lets the library's aggregated, value-free report reach stderr
 * and exits non-zero. It reads its whole source from the environment the parent
 * runner set explicitly, never inheriting the runner's own process environment.
 * @layer Bootstrap
 */

import 'reflect-metadata'

import { BymaxConfigModule } from '@bymax-one/nest-config'
import type { ConfigIssue, ConfigIssueCode } from '@bymax-one/nest-config'
import { Module } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'

import { getScenario } from './scenarios.js'
import type { ProbeScenario } from './scenarios.js'

/** Exit code returned when the argv scenario id is missing or unregistered. */
const USAGE_EXIT_CODE = 2

/**
 * Emit a value-free summary of the collected issues as one JSON line.
 *
 * Wired as the `onValidationError` observability hook, so it runs once
 * immediately before the library throws. It writes only the issue count and the
 * distinct machine-readable codes to stdout, never a variable name or a received
 * value, which is what lets the runner detect the issue codes without ever
 * parsing a secret. The library still throws after this returns.
 *
 * @param issues - The structured, value-free issue list the library collected.
 */
function emitIssueSummary(issues: ReadonlyArray<ConfigIssue>): void {
  const codes: ConfigIssueCode[] = [...new Set(issues.map((issue) => issue.code))].sort()
  process.stdout.write(`${JSON.stringify({ issueCount: issues.length, codes })}\n`)
}

/**
 * Build the throwaway root module that registers the config module once.
 *
 * The source is read from `process.env`, which the runner has set to exactly
 * the scenario's curated record, so validation runs against an explicit,
 * minimal environment. No controller, provider, or HTTP listener is added: the
 * only work is the library's single validation pass during module resolution.
 *
 * @param scenario - The resolved scenario supplying the schema and strict flag.
 * @returns The decorated root module class for `NestFactory.create`.
 */
function buildProbeModule(scenario: ProbeScenario): new () => object {
  @Module({
    imports: [
      BymaxConfigModule.forRoot({
        schema: scenario.schema,
        source: { ...process.env },
        strict: scenario.strict,
        onValidationError: emitIssueSummary,
      }),
    ],
  })
  class ProbeRootModule {}

  return ProbeRootModule
}

/**
 * Resolve the scenario from argv and run its validation to completion.
 *
 * On an unknown or absent id it writes a one-line usage message and exits with a
 * distinct code. On success it closes the context and exits zero; on a
 * validation failure the library throws and the rejection is handled by the
 * top-level catch, which prints the report and exits non-zero.
 */
async function main(): Promise<void> {
  const scenarioId = process.argv[2]
  if (scenarioId === undefined) {
    process.stderr.write('usage: boot-probe <scenario-id>\n')
    process.exit(USAGE_EXIT_CODE)
  }

  const scenario = getScenario(scenarioId)
  if (scenario === undefined) {
    process.stderr.write(`unknown scenario: ${scenarioId}\n`)
    process.exit(USAGE_EXIT_CODE)
  }

  // `abortOnError: false` makes creation reject with the real validation error
  // instead of the framework aborting the process itself; the logger is off so
  // the only stderr content is the library's own report.
  const app = await NestFactory.create(buildProbeModule(scenario), {
    abortOnError: false,
    logger: false,
  })
  await app.close()
  process.exit(0)
}

void main().catch((error: unknown) => {
  // A validation failure lands here before any port is bound. The thrown report
  // is value-free by contract; print it verbatim and exit non-zero so the runner
  // classifies the outcome from the real exit code and captured report.
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
  process.exit(1)
})
