/**
 * @fileoverview The declared HTTP route inventory and a collector that reads the
 * routes actually registered on a running app. The e2e suite compares the two
 * as sets so a drift in either direction fails loudly: a controller route added
 * without a test, or a test asserting a route that no longer exists. Each entry
 * is the exact method and path Nest registers on the Express router, including
 * the `:id` parameter placeholder for the run-lookup route.
 * @layer testing
 */

import type { INestApplication } from '@nestjs/common'

/** One declared route: an uppercase HTTP method and its registered path. */
export interface RouteEntry {
  /** The uppercase HTTP method, for example `GET` or `POST`. */
  readonly method: string
  /** The path as registered on the router, with `:param` placeholders intact. */
  readonly path: string
}

/**
 * Every HTTP route this API declares, in feature order.
 *
 * The e2e drift check asserts the running router carries exactly these routes,
 * so adding or removing a controller route without updating this list fails.
 */
export const ROUTE_INVENTORY: readonly RouteEntry[] = [
  { method: 'GET', path: '/health' },
  { method: 'GET', path: '/config/tree' },
  { method: 'GET', path: '/config/meta' },
  { method: 'GET', path: '/config/mapping' },
  { method: 'GET', path: '/access/get' },
  { method: 'GET', path: '/access/has' },
  { method: 'GET', path: '/access/all' },
  { method: 'POST', path: '/access/mutate' },
  { method: 'GET', path: '/downstream/options' },
  { method: 'GET', path: '/scoped/info' },
  { method: 'GET', path: '/strict/scenarios' },
  { method: 'GET', path: '/cookbook/recipes' },
  { method: 'GET', path: '/boot-lab/scenarios' },
  { method: 'POST', path: '/boot-lab/run' },
  { method: 'GET', path: '/boot-lab/runs/:id' },
]

/** Render a route entry as the canonical `METHOD /path` key used for set comparison. */
export function formatRoute(entry: RouteEntry): string {
  return `${entry.method} ${entry.path}`
}

/** One Express router layer that may carry a terminal route. */
interface ExpressRouteLayer {
  readonly route?: {
    readonly path: string
    readonly methods: Readonly<Record<string, boolean>>
  }
}

/** The minimal Express router surface the collector reads. */
interface ExpressRouter {
  readonly stack: readonly ExpressRouteLayer[]
}

/** The Express application shape exposing the router across Express 4 and 5. */
interface ExpressInstance {
  readonly router?: ExpressRouter
  readonly _router?: ExpressRouter
}

/**
 * Collect the `METHOD /path` keys registered on a running app's Express router.
 *
 * Reads the route layers directly from the adapter's Express instance so the
 * result reflects what the framework actually wired, not a re-derived guess.
 *
 * @param app - The initialized Nest application to introspect.
 * @returns The set of canonical route keys the router carries.
 */
export function collectAppRoutes(app: INestApplication): Set<string> {
  const instance = app.getHttpAdapter().getInstance() as ExpressInstance
  const router = instance.router ?? instance._router
  if (router === undefined) throw new Error('the Express router is not available on the adapter')

  const routes = new Set<string>()
  for (const layer of router.stack) {
    if (layer.route === undefined) continue
    for (const [method, enabled] of Object.entries(layer.route.methods)) {
      if (enabled) routes.add(`${method.toUpperCase()} ${layer.route.path}`)
    }
  }
  return routes
}
