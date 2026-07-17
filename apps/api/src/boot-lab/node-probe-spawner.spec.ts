/**
 * Unit tests for NodeProbeSpawner.
 *
 * Layer: unit.
 * Goal: prove the real spawner captures stdout, stderr, and exit codes, isolates
 * the child from the parent environment, and force-kills a probe that overruns
 * the hard timeout.
 * Mocks: none; tiny inline node scripts stand in for real probes.
 */

import { describe, expect, it } from '@jest/globals'

import type { ProbeSpawnInput } from './boot-lab.tokens.js'
import { NodeProbeSpawner } from './node-probe-spawner.js'

/** Build a spawn input that runs an inline node script with a generous timeout. */
function inlineScript(
  script: string,
  env: Record<string, string> = {},
  timeoutMs = 5000,
): ProbeSpawnInput {
  return { command: process.execPath, args: ['-e', script], env, timeoutMs }
}

describe('NodeProbeSpawner', () => {
  it('captures stdout and a zero exit code', async () => {
    /**
     * Success capture scenario. A script that prints and exits zero must be
     * reported with its stdout and exitCode 0 and no timeout.
     */
    const spawner = new NodeProbeSpawner()

    const result = await spawner.spawn(inlineScript('process.stdout.write("hello")'))

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe('hello')
    expect(result.timedOut).toBe(false)
  })

  it('captures stderr and a non-zero exit code', async () => {
    /**
     * Failure capture scenario. A script that prints to stderr and exits non-zero
     * must be reported with its stderr and the exact exit code.
     */
    const spawner = new NodeProbeSpawner()

    const result = await spawner.spawn(
      inlineScript('process.stderr.write("boom"); process.exit(3)'),
    )

    expect(result.exitCode).toBe(3)
    expect(result.stderr).toBe('boom')
  })

  it('passes the explicit env and never inherits the parent env', async () => {
    /**
     * Isolation scenario. The child must read the explicit variable and must not
     * observe PATH, a variable the parent process always holds, proving the spawn
     * replaces the environment rather than extending it.
     */
    const spawner = new NodeProbeSpawner()
    const script =
      'const { env } = require("node:process"); process.stdout.write((env.CHILD_ONLY ?? "?") + ":" + (env.PATH ? "leaked" : "isolated"))'

    const result = await spawner.spawn(inlineScript(script, { CHILD_ONLY: 'present' }))

    expect(result.stdout).toBe('present:isolated')
  })

  it('settles once with a null exit code when the command cannot be spawned', async () => {
    /**
     * Spawn-failure scenario. A missing executable makes the child emit both an
     * error and a close event; the spawner must settle exactly once on the
     * first, reporting a null exit code and signal, so the trailing close is
     * ignored rather than resolving the promise twice.
     */
    const spawner = new NodeProbeSpawner()

    const result = await spawner.spawn({
      command: '/nonexistent/probe-binary-xyz',
      args: [],
      env: {},
      timeoutMs: 5000,
    })

    expect(result.exitCode).toBeNull()
    expect(result.signal).toBeNull()
    expect(result.timedOut).toBe(false)
  })

  it('force-kills a probe that overruns the hard timeout', async () => {
    /**
     * Timeout scenario. A script that would run far longer than the timeout must
     * be killed by signal, reported with a null exit code and the timeout flag.
     */
    const spawner = new NodeProbeSpawner()

    const result = await spawner.spawn(inlineScript('setTimeout(() => undefined, 10000)', {}, 100))

    expect(result.timedOut).toBe(true)
    expect(result.exitCode).toBeNull()
    expect(result.signal).toBe('SIGKILL')
  })
})
