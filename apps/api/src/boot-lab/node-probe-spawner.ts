/**
 * @fileoverview The production {@link ProbeSpawner}: a thin wrapper over
 * `node:child_process` that launches a probe with an explicit environment and a
 * hard timeout, streams its output into strings, and resolves with a captured
 * result for every termination path. It never rejects: a non-zero exit, a signal
 * kill, and a spawn error are all normal outcomes the runner classifies, so they
 * are reported as data rather than thrown.
 * @layer Service
 */

import { spawn as spawnChild } from 'node:child_process'

import { Injectable } from '@nestjs/common'

import type { ProbeSpawner, ProbeSpawnInput, ProbeSpawnResult } from './boot-lab.tokens.js'

/** Signal used to force-kill a probe that overruns its hard timeout. */
const KILL_SIGNAL: NodeJS.Signals = 'SIGKILL'

/**
 * Launches probes as real child processes with an isolated environment.
 */
@Injectable()
export class NodeProbeSpawner implements ProbeSpawner {
  /**
   * Spawn a probe and resolve with its captured result.
   *
   * The child receives `input.env` as its entire environment; the parent process
   * environment is never merged in. A private timer force-kills the child after
   * the hard timeout and flags the outcome as timed out.
   *
   * @param input - The command, args, explicit env, and hard timeout.
   * @returns The captured exit code, signal, output, and timeout flag.
   */
  public spawn(input: ProbeSpawnInput): Promise<ProbeSpawnResult> {
    return new Promise<ProbeSpawnResult>((resolve) => {
      const child = spawnChild(input.command, [...input.args], { env: { ...input.env } })
      let stdout = ''
      let stderr = ''
      let timedOut = false
      let isSettled = false

      const timer = setTimeout(() => {
        timedOut = true
        child.kill(KILL_SIGNAL)
      }, input.timeoutMs)

      const finish = (exitCode: number | null, signal: NodeJS.Signals | null): void => {
        // A failed spawn emits both `error` and `close`, so `finish` can run
        // twice; the settle guard keeps the first result. Removing it only lets
        // the promise be resolved twice, which the runtime ignores, so its
        // mutants are equivalent rather than observable.
        // Stryker disable next-line ConditionalExpression: equivalent, the promise resolves at most once
        if (isSettled) return
        // Stryker disable next-line BooleanLiteral: equivalent, see the settle-guard note above
        isSettled = true
        clearTimeout(timer)
        resolve({ exitCode, signal, stdout, stderr, timedOut })
      }

      // A piped child always exposes its stdout/stderr streams, so the null
      // guards below never take their absent branch here, and setting an empty
      // encoding falls back to buffer chunks that concatenate identically; both
      // are equivalent. The `.on('data')` calls themselves are exercised by the
      // capture tests, so only their optional-chaining guard is equivalent.
      // Stryker disable next-line all: equivalent, streams are always present and encoding is coerced identically
      child.stdout?.setEncoding('utf8')
      // Stryker disable next-line all: equivalent, streams are always present and encoding is coerced identically
      child.stderr?.setEncoding('utf8')
      // Stryker disable next-line OptionalChaining: equivalent, the piped stdout stream is always present
      child.stdout?.on('data', (chunk: string) => (stdout += chunk))
      // Stryker disable next-line OptionalChaining: equivalent, the piped stderr stream is always present
      child.stderr?.on('data', (chunk: string) => (stderr += chunk))
      child.on('error', () => finish(null, null))
      child.on('close', (code, signal) => finish(code, signal))
    })
  }
}
