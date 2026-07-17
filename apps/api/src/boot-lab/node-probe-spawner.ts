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
        if (isSettled) return
        isSettled = true
        clearTimeout(timer)
        resolve({ exitCode, signal, stdout, stderr, timedOut })
      }

      child.stdout?.setEncoding('utf8')
      child.stderr?.setEncoding('utf8')
      child.stdout?.on('data', (chunk: string) => (stdout += chunk))
      child.stderr?.on('data', (chunk: string) => (stderr += chunk))
      child.on('error', () => finish(null, null))
      child.on('close', (code, signal) => finish(code, signal))
    })
  }
}
