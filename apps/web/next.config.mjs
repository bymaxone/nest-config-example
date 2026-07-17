/**
 * @fileoverview Next.js 16 configuration for apps/web.
 *
 * This dashboard talks to apps/api directly over HTTP from the browser using
 * `NEXT_PUBLIC_API_URL` (see lib/api-client.ts); there is no same-origin proxy,
 * no cookie-based session, and no WebSocket, so this config carries only the
 * standard security headers and a CSP scoped to that one origin.
 *
 * @module next.config
 */

import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * The API origin the dashboard is allowed to reach, normalized to a bare origin
 * so a path, whitespace, or CSP delimiter in `NEXT_PUBLIC_API_URL` can neither
 * break nor widen the CSP. Falls back to the local dev API (matching
 * lib/api-client.ts) when the variable is unset or unparseable.
 */
const apiOrigin = (() => {
  const raw = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001'
  try {
    return new URL(raw).origin
  } catch {
    return 'http://localhost:3001'
  }
})()

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pins the workspace root explicitly so Turbopack never has to guess between
  // this repo's own pnpm-workspace.yaml and one found further up the tree (for
  // example inside a nested git worktree checkout).
  turbopack: {
    root: path.resolve(__dirname, '../..'),
  },

  async headers() {
    const isProduction = process.env['NODE_ENV'] === 'production'
    return [
      {
        source: '/(.*)',
        headers: [
          // Prevent MIME-type sniffing — required by browsers to honour declared Content-Type.
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Deny embedding in <iframe>, <embed>, or <object> to block clickjacking.
          { key: 'X-Frame-Options', value: 'DENY' },
          // Restrict Referer header to origin only on cross-origin requests.
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Force HTTPS for 1 year in production; disabled in dev to avoid breaking localhost.
          ...(isProduction
            ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
            : []),
          // Basic CSP: same-origin resources, plus the demonstration API for data fetches.
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              // Unsafe-inline is required for RSC streaming and React hydration in Next.js.
              "script-src 'self' 'unsafe-inline'",
              // Allow the dashboard's cross-origin fetches to the API origin
              // (normalized above); without it the browser blocks the data fetches.
              `connect-src 'self' ${apiOrigin}`,
              "img-src 'self' data:",
              "style-src 'self' 'unsafe-inline'",
              "font-src 'self'",
              "frame-ancestors 'none'",
            ]
              .join('; ')
              .trim(),
          },
        ],
      },
    ]
  },
}

export default nextConfig
