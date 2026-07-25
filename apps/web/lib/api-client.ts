/**
 * @fileoverview Typed HTTP client for apps/api. Every page reads server state
 * exclusively through this module: no component calls `fetch` directly. The
 * response shapes below are this app's own local interfaces, mirroring what
 * the API controllers return; the dashboard never imports the library the API
 * validates its configuration with, so it owns these types independently
 * rather than sharing them.
 *
 * `request` returns a discriminated `ApiResult<T>` instead of throwing, so
 * callers (mostly TanStack Query hooks) can distinguish a network/parse
 * failure from a structured HTTP error body without a try/catch at every call
 * site; `unwrap` adapts that result to the throwing shape TanStack Query's
 * `queryFn`/`mutationFn` expect.
 * @layer lib
 */

/** One structured, value-free validation issue, as returned by the shared Zod pipe. */
export interface ApiValidationIssue {
  readonly path: string
  readonly code: string
  readonly message: string
}

/** The discriminated failure branch of an {@link ApiResult}. */
export interface ApiFailure {
  readonly ok: false
  /** The HTTP status code, or `0` when the request never reached the server. */
  readonly status: number
  /** A human-readable, value-free message suitable for a toast. */
  readonly message: string
  /** Structured validation issues, present only for a 400 validation failure. */
  readonly issues?: readonly ApiValidationIssue[] | undefined
}

/** The discriminated success branch of an {@link ApiResult}. */
export interface ApiSuccess<T> {
  readonly ok: true
  readonly data: T
}

/** The result of any API call: a successful payload or a structured failure. */
export type ApiResult<T> = ApiSuccess<T> | ApiFailure

/** An error thrown by {@link unwrap} for a failed {@link ApiResult}, carrying its status. */
export class ApiClientError extends Error {
  /** The HTTP status code, or `0` when the request never reached the server. */
  public readonly status: number
  /** Structured validation issues, present only for a 400 validation failure. */
  public readonly issues?: readonly ApiValidationIssue[] | undefined

  public constructor(failure: ApiFailure) {
    super(failure.message)
    this.name = 'ApiClientError'
    this.status = failure.status
    this.issues = failure.issues
  }
}

/** The shape of the structured error envelope the API's validation pipe returns. */
interface ErrorEnvelope {
  readonly error?: {
    readonly code?: string
    readonly message?: string
    readonly issues?: readonly ApiValidationIssue[]
  }
}

/**
 * Resolve the API base URL from `NEXT_PUBLIC_API_URL`.
 *
 * @returns The configured base URL, defaulting to the local API port used by
 * both local development and the CI web-build job.
 */
export function resolveApiUrl(): string {
  return process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001'
}

/** Narrow an unknown JSON body to a best-effort error envelope. */
function readErrorEnvelope(body: unknown): ErrorEnvelope['error'] {
  if (typeof body !== 'object' || body === null || !('error' in body)) return undefined
  const { error } = body as ErrorEnvelope
  return error
}

/** Parse a response body as JSON, tolerating an empty body. */
async function readJson(response: Response): Promise<unknown> {
  const text = await response.text()
  if (text.length === 0) return undefined
  return JSON.parse(text) as unknown
}

/**
 * Issue a JSON request against apps/api and adapt the outcome to an {@link ApiResult}.
 *
 * @typeParam T - The expected successful payload shape.
 * @param path - The request path, joined to {@link resolveApiUrl}'s base URL.
 * @param init - Optional `fetch` overrides (method, body, headers).
 * @returns A success result with the parsed payload, or a structured failure;
 * never throws for an HTTP-level or network-level failure.
 */
export async function request<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  let response: Response
  try {
    response = await fetch(`${resolveApiUrl()}${path}`, {
      ...init,
      headers: { 'content-type': 'application/json', ...init?.headers },
    })
  } catch {
    return { ok: false, status: 0, message: 'the API is unreachable' }
  }

  let body: unknown
  try {
    body = await readJson(response)
  } catch {
    return { ok: false, status: response.status, message: 'the API returned a malformed response' }
  }

  if (!response.ok) {
    const envelope = readErrorEnvelope(body)
    return {
      ok: false,
      status: response.status,
      message: envelope?.message ?? `request failed with status ${response.status}`,
      issues: envelope?.issues,
    }
  }

  return { ok: true, data: body as T }
}

/**
 * Adapt an {@link ApiResult} to the throwing convention TanStack Query expects.
 *
 * @typeParam T - The expected successful payload shape.
 * @param result - The result to unwrap.
 * @returns The successful payload.
 * @throws ApiClientError when the result is a failure.
 */
export function unwrap<T>(result: ApiResult<T>): T {
  if (result.ok) return result.data
  throw new ApiClientError(result)
}

/** The payload returned by `GET /health`. */
export interface HealthReport {
  readonly status: 'up'
  readonly uptimeSeconds: number
  readonly validationDurationMs: number
  readonly servedRequests: number
}

/**
 * Fetch the API's liveness and boot-validation report.
 *
 * @returns The parsed health report.
 * @throws ApiClientError when the API is unreachable or returns a failure.
 */
export async function getHealth(): Promise<HealthReport> {
  return unwrap(await request<HealthReport>('/health'))
}

/** The metadata summary returned by `GET /config/meta`. */
export interface ConfigMeta {
  readonly namespaces: readonly string[]
  readonly leafCount: number
  readonly strict: boolean
  readonly validationDurationMs: number
}

/**
 * Fetch the configuration metadata summary.
 *
 * @returns Namespaces, leaf count, strict flag, and validation duration.
 * @throws ApiClientError when the API is unreachable or returns a failure.
 */
export async function getConfigMeta(): Promise<ConfigMeta> {
  return unwrap(await request<ConfigMeta>('/config/meta'))
}

/**
 * Fetch the validated configuration tree with secret leaves masked.
 *
 * The tree shape is schema-driven and not enumerable at this app's compile
 * time, so it is typed as an opaque nested record; {@link ConfigTree}'s
 * rendering logic walks it structurally.
 *
 * @returns The masked configuration tree.
 * @throws ApiClientError when the API is unreachable or returns a failure.
 */
export async function getConfigTree(): Promise<Record<string, unknown>> {
  return unwrap(await request<Record<string, unknown>>('/config/tree'))
}

/** One row of the path -> environment-variable mapping table. */
export interface MappingRow {
  readonly path: string
  readonly variable: string
  readonly type: string
  readonly hasDefault: boolean
  /** Whether the leaf validates with its variable unset and no default filling it. */
  readonly optional: boolean
  readonly overridden: boolean
}

/**
 * Fetch the schema-derived path -> environment-variable mapping table.
 *
 * @returns The mapping rows in schema order.
 * @throws ApiClientError when the API is unreachable or returns a failure.
 */
export async function getMapping(): Promise<readonly MappingRow[]> {
  return unwrap(await request<readonly MappingRow[]>('/config/mapping'))
}

/** The three machine-readable issue codes the library can attach to a report. */
export type ProbeIssueCode =
  'BYMAX_CONFIG_MISSING' | 'BYMAX_CONFIG_INVALID' | 'BYMAX_CONFIG_UNKNOWN_KEY'

/** Public, value-free expected-outcome metadata for a Boot Lab scenario. */
export interface ScenarioExpectationView {
  readonly exitClass: 'success' | 'validation'
  readonly issueCodes: readonly ProbeIssueCode[]
  readonly issueCount?: number
}

/** Public metadata for one Boot Lab scenario; never includes its source or secret value. */
export interface ScenarioView {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly strict: boolean
  readonly expected: ScenarioExpectationView
  readonly plantsSecret: boolean
}

/**
 * Fetch the curated Boot Lab scenarios.
 *
 * @returns The scenario views in registry order.
 * @throws ApiClientError when the API is unreachable or returns a failure
 * (a 403 means `features.bootLab` is off).
 */
export async function getBootLabScenarios(): Promise<readonly ScenarioView[]> {
  return unwrap(await request<readonly ScenarioView[]>('/boot-lab/scenarios'))
}

/** The machine-checked proofs attached to a completed Boot Lab run. */
export interface RunProofs {
  readonly expectedCodesMatched: boolean
  readonly plantedSecretAbsent?: boolean
}

/** The response shape for a single Boot Lab run. */
export interface BootLabRunView {
  readonly id: string
  readonly scenarioId: string
  readonly startedAt: string
  readonly outcome: 'success' | 'validation-failure' | 'infrastructure'
  readonly exitCode: number | null
  readonly durationMs: number
  readonly timedOut: boolean
  readonly detectedCodes: readonly ProbeIssueCode[]
  readonly reportText?: string
  readonly issueCount?: number
  readonly proofs: RunProofs
}

/**
 * Trigger a Boot Lab probe run for a statically defined scenario id.
 *
 * The API awaits the whole probe launch before responding, so the returned
 * view is already final; the dashboard still follows up with
 * {@link getBootLabRun} to demonstrate the run-lookup endpoint.
 *
 * @param scenarioId - The scenario id to run.
 * @returns The recorded run's response view.
 * @throws ApiClientError with status 404 for an unknown scenario, 409 when a
 * run is already in progress, or 403 when the Boot Lab is disabled.
 */
export async function postBootLabRun(scenarioId: string): Promise<BootLabRunView> {
  return unwrap(
    await request<BootLabRunView>('/boot-lab/run', {
      method: 'POST',
      body: JSON.stringify({ scenarioId }),
    }),
  )
}

/**
 * Fetch a recorded Boot Lab run by its id.
 *
 * @param id - The run id to look up.
 * @returns The stored run's response view.
 * @throws ApiClientError when the run id is unknown or the API is unreachable.
 */
export async function getBootLabRun(id: string): Promise<BootLabRunView> {
  return unwrap(await request<BootLabRunView>(`/boot-lab/runs/${encodeURIComponent(id)}`))
}

/** The result of resolving a single dot-path through `GET /access/get`. */
export interface AccessValueResult {
  readonly path: string
  readonly value: unknown
  readonly runtimeType: string
}

/**
 * Resolve a single configuration dot-path to its value and runtime type.
 *
 * @param path - The `namespace.leaf` dot-path to resolve.
 * @returns The path, its (possibly masked) value, and its runtime type.
 * @throws ApiClientError with status 404 when the path is not in the schema-derived whitelist.
 */
export async function getAccessValue(path: string): Promise<AccessValueResult> {
  return unwrap(await request<AccessValueResult>(`/access/get?path=${encodeURIComponent(path)}`))
}

/** The response shape of `GET /access/has`. */
export interface AccessHasResult {
  readonly path: string
  readonly present: boolean
}

/**
 * Report whether a configuration dot-path resolves to a defined value.
 *
 * @param path - The `namespace.leaf` dot-path to check.
 * @returns The path and whether it resolves to a defined value.
 * @throws ApiClientError with status 404 when the path is not in the schema-derived whitelist.
 */
export async function getAccessHas(path: string): Promise<AccessHasResult> {
  return unwrap(await request<AccessHasResult>(`/access/has?path=${encodeURIComponent(path)}`))
}

/** One annotated leaf in the `GET /access/all` masked, typed tree. */
export interface AnnotatedLeaf {
  readonly value: unknown
  readonly runtimeType: string
}

/** The full annotated tree returned by `GET /access/all`. */
export type AnnotatedTree = Record<string, Record<string, AnnotatedLeaf>>

/**
 * Fetch the masked configuration tree annotated with each leaf's runtime type.
 *
 * @returns The annotated tree.
 * @throws ApiClientError when the API is unreachable or returns a failure.
 */
export async function getAccessAll(): Promise<AnnotatedTree> {
  return unwrap(await request<AnnotatedTree>('/access/all'))
}

/** The result of the deep-freeze mutation probe, `POST /access/mutate`. */
export interface MutationProbeResult {
  readonly threw: boolean
  readonly errorName: string
  readonly message: string
  readonly valueUnchanged: boolean
}

/**
 * Run the deep-freeze mutation probe against the running configuration.
 *
 * @returns Whether the attempt threw, the caught error, and whether the
 * configuration snapshot stayed unchanged.
 * @throws ApiClientError when the API is unreachable or returns a failure.
 */
export async function postAccessMutate(): Promise<MutationProbeResult> {
  return unwrap(await request<MutationProbeResult>('/access/mutate', { method: 'POST' }))
}

/** The response view served by `GET /strict/scenarios`. */
export interface StrictScenariosView {
  readonly appStrict: boolean
  readonly strictScenarioId: string
  readonly contrastScenarioId: string
  readonly explanation: string
}

/**
 * Fetch the strict-mode metadata: this app's own strict flag plus the
 * contrasting Boot Lab scenario ids.
 *
 * @returns The strict metadata view.
 * @throws ApiClientError when the API is unreachable or returns a failure.
 */
export async function getStrictScenarios(): Promise<StrictScenariosView> {
  return unwrap(await request<StrictScenariosView>('/strict/scenarios'))
}

/** One testing cookbook recipe, its metadata plus its real source file's text. */
export interface CookbookRecipe {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly filePath: string
  readonly code: string
}

/**
 * Fetch the testing cookbook's recipes.
 *
 * @returns The recipes in curated order, each carrying its real source file's text.
 * @throws ApiClientError when the API is unreachable or returns a failure.
 */
export async function getCookbookRecipes(): Promise<readonly CookbookRecipe[]> {
  return unwrap(await request<readonly CookbookRecipe[]>('/cookbook/recipes'))
}

/** The options the fake sibling library resolved from validated configuration. */
export interface FakeLibOptionsView {
  readonly url: string
  readonly namespace: string
  readonly ttlSeconds: number
}

/** Proof that the `BYMAX_CONFIG`-injected root is the reference `getAll()` returns. */
export interface RawConfigTokenView {
  readonly namespaceCount: number
  readonly sameReferenceAsConfigService: boolean
}

/** The response view of `GET /downstream/options`. */
export interface DownstreamOptionsView {
  readonly fakeLib: FakeLibOptionsView
  readonly rawConfigToken: RawConfigTokenView
}

/**
 * Fetch the downstream composition view.
 *
 * @returns The sibling library's resolved options and the token-composition proof.
 * @throws ApiClientError when the API is unreachable or returns a failure.
 */
export async function getDownstreamOptions(): Promise<DownstreamOptionsView> {
  return unwrap(await request<DownstreamOptionsView>('/downstream/options'))
}

/** The response view of `GET /scoped/info`, read from a module-local registration. */
export interface ScopedInfoView {
  readonly label: string
  readonly ttlSeconds: number
}

/**
 * Fetch the scoped registration's own validated values.
 *
 * @returns The label and TTL leaves resolved from the module-scoped config.
 * @throws ApiClientError when the API is unreachable or returns a failure.
 */
export async function getScopedInfo(): Promise<ScopedInfoView> {
  return unwrap(await request<ScopedInfoView>('/scoped/info'))
}
