/**
 * @fileoverview Unit tests for the typed API client's base request plumbing:
 * `request`, `unwrap`, `resolveApiUrl`, and `getHealth`. `fetch` is mocked at
 * the global level; no network call ever leaves the test process.
 *
 * @module lib/api-client.test
 */

import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  ApiClientError,
  getAccessAll,
  getAccessHas,
  getAccessValue,
  getBootLabRun,
  getBootLabScenarios,
  getConfigMeta,
  getConfigTree,
  getCookbookRecipes,
  getDownstreamOptions,
  getHealth,
  getMapping,
  getScopedInfo,
  getStrictScenarios,
  postAccessMutate,
  postBootLabRun,
  request,
  resolveApiUrl,
  unwrap,
} from './api-client.js'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

/** Stub `fetch` to resolve with a canned Response. */
function stubFetch(response: Response): void {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))
}

/** Stub `fetch` with a JSON 200 body and return the mock for call-argument assertions. */
function stubJson(body: unknown): ReturnType<typeof vi.fn> {
  const mock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }))
  vi.stubGlobal('fetch', mock)
  return mock
}

/** The request URL fetch was called with on its first (and only) invocation. */
function calledUrl(mock: ReturnType<typeof vi.fn>): string {
  return (mock.mock.calls[0]?.[0] as string) ?? ''
}

/** The request init fetch was called with on its first invocation. */
function calledInit(mock: ReturnType<typeof vi.fn>): RequestInit {
  return (mock.mock.calls[0]?.[1] as RequestInit | undefined) ?? {}
}

describe('resolveApiUrl', () => {
  it('defaults to the local API port when NEXT_PUBLIC_API_URL is unset', () => {
    // Scenario: no env var configured.
    // Protects: the documented local-dev/CI default.
    const original = process.env['NEXT_PUBLIC_API_URL']
    delete process.env['NEXT_PUBLIC_API_URL']
    try {
      expect(resolveApiUrl()).toBe('http://localhost:3001')
    } finally {
      if (original !== undefined) process.env['NEXT_PUBLIC_API_URL'] = original
    }
  })

  it('uses NEXT_PUBLIC_API_URL when set', () => {
    // Scenario: a deployment-specific API origin is configured.
    // Protects: the env override path.
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.com')
    expect(resolveApiUrl()).toBe('https://api.example.com')
  })
})

describe('request', () => {
  it('returns a success result for a 2xx JSON response', async () => {
    // Scenario: the API returns 200 with a JSON body.
    // Protects: the success branch and payload passthrough.
    stubFetch(new Response(JSON.stringify({ hello: 'world' }), { status: 200 }))

    const result = await request<{ hello: string }>('/health')
    expect(result).toEqual({ ok: true, data: { hello: 'world' } })
  })

  it('returns a success result for an empty 2xx body', async () => {
    // Scenario: a 200 response with no body (e.g. a bare acknowledgement).
    // Protects: the empty-body tolerance in readJson.
    stubFetch(new Response('', { status: 200 }))

    const result = await request<undefined>('/health')
    expect(result).toEqual({ ok: true, data: undefined })
  })

  it('returns a structured failure for a 400 validation envelope', async () => {
    // Scenario: the shared Zod pipe rejects the request with issues.
    // Protects: envelope parsing and issue passthrough.
    const body = {
      error: {
        code: 'VALIDATION',
        message: 'bad path',
        issues: [{ path: 'path', code: 'too_small', message: 'short' }],
      },
    }
    stubFetch(new Response(JSON.stringify(body), { status: 400 }))

    const result = await request('/access/get')
    expect(result).toEqual({
      ok: false,
      status: 400,
      message: 'bad path',
      issues: [{ path: 'path', code: 'too_small', message: 'short' }],
    })
  })

  it('falls back to a generic message when the failure body has no envelope', async () => {
    // Scenario: a well-formed JSON error body that carries no `error` envelope.
    // Protects: the envelope?.message fallback.
    stubFetch(new Response(JSON.stringify({ unrelated: true }), { status: 502 }))

    const result = await request('/health')
    expect(result).toEqual({ ok: false, status: 502, message: 'request failed with status 502' })
  })

  it('falls back to a generic message for a non-object failure body', async () => {
    // Scenario: a failure whose JSON body is a bare string, not an object.
    // Protects: the `typeof body !== 'object'` arm of the envelope guard.
    stubFetch(new Response(JSON.stringify('just a string'), { status: 500 }))

    const result = await request('/health')
    expect(result).toEqual({ ok: false, status: 500, message: 'request failed with status 500' })
  })

  it('falls back to a generic message for a null failure body', async () => {
    // Scenario: a failure whose JSON body is literally null.
    // Protects: the `body === null` arm of the envelope guard.
    stubFetch(new Response(JSON.stringify(null), { status: 500 }))

    const result = await request('/health')
    expect(result).toEqual({ ok: false, status: 500, message: 'request failed with status 500' })
  })

  it('sends a JSON content-type header on every request', async () => {
    // Scenario: any request is issued.
    // Protects: the default content-type header merged into the fetch init.
    const mock = stubJson({ ok: true })

    await request('/health')

    const headers = (calledInit(mock).headers ?? {}) as Record<string, string>
    expect(headers['content-type']).toBe('application/json')
  })

  it('returns a network failure when fetch rejects', async () => {
    // Scenario: the API is unreachable (connection refused, DNS failure).
    // Protects: the catch branch around fetch, status 0.
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')))

    const result = await request('/health')
    expect(result).toEqual({ ok: false, status: 0, message: 'the API is unreachable' })
  })

  it('returns a parse failure when a 2xx body is malformed JSON', async () => {
    // Scenario: the server claims success but the body cannot be parsed.
    // Protects: the readJson catch branch on a successful status.
    stubFetch(new Response('{not json', { status: 200 }))

    const result = await request('/health')
    expect(result).toEqual({
      ok: false,
      status: 200,
      message: 'the API returned a malformed response',
    })
  })
})

describe('unwrap', () => {
  it('returns the payload for a success result', () => {
    // Scenario: a successful ApiResult.
    // Protects: the pass-through branch.
    expect(unwrap({ ok: true, data: 42 })).toBe(42)
  })

  it('throws ApiClientError carrying the status for a failure result', () => {
    // Scenario: a failed ApiResult.
    // Protects: the throwing adapter TanStack Query relies on.
    const failure = { ok: false as const, status: 404, message: 'unknown path' }
    expect(() => unwrap(failure)).toThrow(ApiClientError)
    try {
      unwrap(failure)
    } catch (error) {
      expect(error).toBeInstanceOf(ApiClientError)
      expect((error as ApiClientError).name).toBe('ApiClientError')
      expect((error as ApiClientError).status).toBe(404)
      expect((error as ApiClientError).message).toBe('unknown path')
    }
  })
})

describe('getHealth', () => {
  it('resolves the parsed health report on success', async () => {
    // Scenario: the API is up and returns a well-formed health report.
    // Protects: getHealth's endpoint wiring end to end.
    stubFetch(
      new Response(
        JSON.stringify({
          status: 'up',
          uptimeSeconds: 5,
          validationDurationMs: 1.5,
          servedRequests: 1,
        }),
        { status: 200 },
      ),
    )

    await expect(getHealth()).resolves.toEqual({
      status: 'up',
      uptimeSeconds: 5,
      validationDurationMs: 1.5,
      servedRequests: 1,
    })
  })

  it('rejects with ApiClientError when the API is unreachable', async () => {
    // Scenario: the network call fails.
    // Protects: getHealth surfaces the unwrap throw.
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')))

    await expect(getHealth()).rejects.toThrow(ApiClientError)
  })
})

describe('getConfigMeta', () => {
  it('resolves the parsed metadata summary on success', async () => {
    // Scenario: the API returns the metadata summary.
    // Protects: getConfigMeta's endpoint wiring.
    stubFetch(
      new Response(
        JSON.stringify({
          namespaces: ['server', 'database'],
          leafCount: 2,
          strict: false,
          validationDurationMs: 0.8,
        }),
        { status: 200 },
      ),
    )

    await expect(getConfigMeta()).resolves.toEqual({
      namespaces: ['server', 'database'],
      leafCount: 2,
      strict: false,
      validationDurationMs: 0.8,
    })
  })

  it('rejects with ApiClientError on a failure response', async () => {
    // Scenario: the API returns a 500.
    // Protects: getConfigMeta surfaces the unwrap throw.
    stubFetch(new Response(JSON.stringify({ error: { message: 'boom' } }), { status: 500 }))

    await expect(getConfigMeta()).rejects.toThrow(ApiClientError)
  })
})

describe('getConfigTree', () => {
  it('resolves the masked configuration tree on success', async () => {
    // Scenario: the API returns a nested configuration tree.
    // Protects: getConfigTree's endpoint wiring and opaque passthrough.
    const tree = { server: { port: 3001 }, auth: { jwtSecret: '********' } }
    stubFetch(new Response(JSON.stringify(tree), { status: 200 }))

    await expect(getConfigTree()).resolves.toEqual(tree)
  })
})

describe('getMapping', () => {
  it('resolves the mapping rows on success', async () => {
    // Scenario: the API returns the schema-derived mapping table.
    // Protects: getMapping's endpoint wiring.
    const rows = [
      {
        path: 'server.port',
        variable: 'SERVER_PORT',
        type: 'number',
        hasDefault: true,
        overridden: false,
      },
    ]
    stubFetch(new Response(JSON.stringify(rows), { status: 200 }))

    await expect(getMapping()).resolves.toEqual(rows)
  })
})

describe('read endpoint paths', () => {
  it('requests each read endpoint at its documented path', async () => {
    // Scenario: the four parameterless read endpoints are fetched.
    // Protects: each endpoint's literal path, so none can be blanked to the base URL.
    let mock = stubJson({})
    await getHealth()
    expect(calledUrl(mock)).toBe('http://localhost:3001/health')

    mock = stubJson({})
    await getConfigMeta()
    expect(calledUrl(mock)).toBe('http://localhost:3001/config/meta')

    mock = stubJson({})
    await getConfigTree()
    expect(calledUrl(mock)).toBe('http://localhost:3001/config/tree')

    mock = stubJson([])
    await getMapping()
    expect(calledUrl(mock)).toBe('http://localhost:3001/config/mapping')
  })
})

describe('boot-lab endpoints', () => {
  it('fetches the scenario list from /boot-lab/scenarios', async () => {
    // Scenario: the boot-lab scenario registry is requested.
    // Protects: getBootLabScenarios' path and passthrough.
    const mock = stubJson([{ id: 'valid' }])

    await expect(getBootLabScenarios()).resolves.toEqual([{ id: 'valid' }])
    expect(calledUrl(mock)).toBe('http://localhost:3001/boot-lab/scenarios')
  })

  it('posts a run to /boot-lab/run with the scenario id in the body', async () => {
    // Scenario: a run is triggered for a scenario id.
    // Protects: the POST method and the JSON-encoded scenarioId body.
    const mock = stubJson({ id: 'run-1', outcome: 'success' })

    await expect(postBootLabRun('valid')).resolves.toMatchObject({ id: 'run-1' })
    expect(calledUrl(mock)).toBe('http://localhost:3001/boot-lab/run')
    const init = calledInit(mock)
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify({ scenarioId: 'valid' }))
  })

  it('fetches a recorded run by its url-encoded id', async () => {
    // Scenario: a run lookup for an id needing url-encoding.
    // Protects: getBootLabRun's encodeURIComponent path building.
    const mock = stubJson({ id: 'a b', outcome: 'success' })

    await expect(getBootLabRun('a b')).resolves.toMatchObject({ id: 'a b' })
    expect(calledUrl(mock)).toBe('http://localhost:3001/boot-lab/runs/a%20b')
  })
})

describe('access endpoints', () => {
  it('resolves a single dot-path through /access/get', async () => {
    // Scenario: a typed read of one leaf.
    // Protects: getAccessValue's encodeURIComponent query building.
    const mock = stubJson({ path: 'server.port', value: 3001, runtimeType: 'number' })

    await expect(getAccessValue('server.port')).resolves.toMatchObject({ value: 3001 })
    expect(calledUrl(mock)).toBe('http://localhost:3001/access/get?path=server.port')
  })

  it('checks presence through /access/has', async () => {
    // Scenario: a presence check for one leaf.
    // Protects: getAccessHas' encodeURIComponent query building.
    const mock = stubJson({ path: 'mail.replyTo', present: false })

    await expect(getAccessHas('mail.replyTo')).resolves.toEqual({
      path: 'mail.replyTo',
      present: false,
    })
    expect(calledUrl(mock)).toBe('http://localhost:3001/access/has?path=mail.replyTo')
  })

  it('fetches the annotated tree from /access/all', async () => {
    // Scenario: the full annotated tree is requested.
    // Protects: getAccessAll's path and passthrough.
    const tree = { server: { port: { value: 3001, runtimeType: 'number' } } }
    const mock = stubJson(tree)

    await expect(getAccessAll()).resolves.toEqual(tree)
    expect(calledUrl(mock)).toBe('http://localhost:3001/access/all')
  })

  it('posts the mutation probe to /access/mutate', async () => {
    // Scenario: the deep-freeze mutation probe is triggered.
    // Protects: postAccessMutate's POST method and path.
    const mock = stubJson({
      threw: true,
      errorName: 'TypeError',
      message: '',
      valueUnchanged: true,
    })

    await expect(postAccessMutate()).resolves.toMatchObject({ threw: true })
    expect(calledUrl(mock)).toBe('http://localhost:3001/access/mutate')
    expect(calledInit(mock).method).toBe('POST')
  })
})

describe('strict and cookbook endpoints', () => {
  it('fetches strict metadata from /strict/scenarios', async () => {
    // Scenario: the strict-mode metadata is requested.
    // Protects: getStrictScenarios' path and passthrough.
    const view = {
      appStrict: false,
      strictScenarioId: 'strict-unknown',
      contrastScenarioId: 'valid',
      explanation: 'x',
    }
    const mock = stubJson(view)

    await expect(getStrictScenarios()).resolves.toEqual(view)
    expect(calledUrl(mock)).toBe('http://localhost:3001/strict/scenarios')
  })

  it('fetches recipes from /cookbook/recipes', async () => {
    // Scenario: the testing cookbook recipes are requested.
    // Protects: getCookbookRecipes' path and passthrough.
    const recipes = [{ id: 'r1', title: 't', description: 'd', filePath: 'f', code: 'c' }]
    const mock = stubJson(recipes)

    await expect(getCookbookRecipes()).resolves.toEqual(recipes)
    expect(calledUrl(mock)).toBe('http://localhost:3001/cookbook/recipes')
  })
})

describe('composition endpoints', () => {
  it('fetches the downstream composition view from /downstream/options', async () => {
    // Scenario: the downstream composition view is requested.
    // Protects: getDownstreamOptions' path and passthrough.
    const view = {
      fakeLib: { url: 'redis://localhost:6379', namespace: 'ns', ttlSeconds: 900 },
      rawConfigToken: { namespaceCount: 8, sameReferenceAsConfigService: true },
    }
    const mock = stubJson(view)

    await expect(getDownstreamOptions()).resolves.toEqual(view)
    expect(calledUrl(mock)).toBe('http://localhost:3001/downstream/options')
  })

  it('fetches the scoped registration view from /scoped/info', async () => {
    // Scenario: the scoped registration's own values are requested.
    // Protects: getScopedInfo's path and passthrough.
    const view = { label: 'scoped-demo', ttlSeconds: 60 }
    const mock = stubJson(view)

    await expect(getScopedInfo()).resolves.toEqual(view)
    expect(calledUrl(mock)).toBe('http://localhost:3001/scoped/info')
  })
})
