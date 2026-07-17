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
  getConfigMeta,
  getConfigTree,
  getHealth,
  getMapping,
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
