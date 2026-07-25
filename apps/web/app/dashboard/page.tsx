/**
 * @fileoverview The Overview page: the dashboard's home route. Renders the
 * health strip, the masked configuration tree, and the derived environment
 * table, all sourced live from apps/api.
 * @layer app
 */

import { OverviewPage } from '@/components/config/overview-page'

/** The `/dashboard` route entry, delegating to {@link OverviewPage}. */
export default function Page() {
  return <OverviewPage />
}
