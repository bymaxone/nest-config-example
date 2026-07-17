/**
 * @fileoverview Dependency-injection tokens and seams for the Boot Lab. The
 * child-process spawner is hidden behind a `Symbol` token so the runner depends
 * on an interface rather than `node:child_process` directly, which lets unit
 * tests substitute a deterministic fake. The resolved runtime options (node
 * executable, compiled probe path, hard timeout, ring-buffer size) are provided
 * under a second token so nothing reads them from ambient globals.
 * @layer Constants
 */

/**
 * Injection token for the {@link ProbeSpawner} seam.
 *
 * A module-local `Symbol`, injected explicitly with `@Inject(PROBE_SPAWNER)`, so
 * the concrete `node:child_process` wrapper is swapped for a fake in tests.
 */
export const PROBE_SPAWNER: unique symbol = Symbol('PROBE_SPAWNER')

/**
 * Injection token for the resolved {@link BootLabOptions}.
 *
 * A module-local `Symbol`, injected with `@Inject(BOOT_LAB_OPTIONS)` by the
 * runner and the run store.
 */
export const BOOT_LAB_OPTIONS: unique symbol = Symbol('BOOT_LAB_OPTIONS')

/**
 * The explicit request handed to the spawner for a single probe launch.
 *
 * The `env` record is the child's entire environment: the parent process
 * environment is never merged in, which is the isolation guarantee the runner
 * enforces and the tests assert.
 */
export interface ProbeSpawnInput {
  /** Absolute path to the node executable that runs the probe. */
  readonly command: string
  /** The probe script path followed by the scenario id. */
  readonly args: readonly string[]
  /** The child's complete environment; never includes the parent env. */
  readonly env: Readonly<Record<string, string>>
  /** Hard timeout in milliseconds after which the child is force-killed. */
  readonly timeoutMs: number
}

/**
 * The captured outcome of a single probe launch.
 *
 * `exitCode` is `null` when a signal terminated the child; `timedOut` is true
 * only when the runner's hard timeout fired.
 */
export interface ProbeSpawnResult {
  /** The process exit code, or `null` when a signal ended the process. */
  readonly exitCode: number | null
  /** The terminating signal, or `null` when the process exited normally. */
  readonly signal: NodeJS.Signals | null
  /** Everything the child wrote to stdout. */
  readonly stdout: string
  /** Everything the child wrote to stderr. */
  readonly stderr: string
  /** Whether the hard timeout force-killed the child. */
  readonly timedOut: boolean
}

/**
 * The injectable child-process seam.
 *
 * Implemented by the real `node:child_process` wrapper in production and by a
 * deterministic fake in unit tests.
 */
export interface ProbeSpawner {
  /**
   * Launch a probe and resolve with its captured result.
   *
   * @param input - The command, args, explicit env, and hard timeout.
   * @returns The captured exit code, signal, output, and timeout flag.
   */
  spawn(input: ProbeSpawnInput): Promise<ProbeSpawnResult>
}

/**
 * The resolved runtime options the Boot Lab services depend on.
 */
export interface BootLabOptions {
  /** Absolute path to the node executable used to launch probes. */
  readonly nodeExecPath: string
  /** Absolute path to the compiled probe entrypoint. */
  readonly probeScriptPath: string
  /** Hard timeout in milliseconds enforced on every probe launch. */
  readonly timeoutMs: number
  /** Maximum number of runs retained in the in-memory ring buffer. */
  readonly historyLimit: number
}
