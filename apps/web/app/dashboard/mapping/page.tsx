/**
 * @fileoverview The Mapping Explorer page: the schema-derived path -> variable
 * table, with a namespace filter, legacy-override highlighting, and a
 * copy-as-`.env` action.
 * @layer app
 */

'use client'

import { useQuery } from '@tanstack/react-query'

import { CopyEnvButton } from '@/components/mapping/copy-env-button'
import { MappingTable } from '@/components/mapping/mapping-table'
import { Card, CardContent } from '@/components/ui/card'
import { getMapping } from '@/lib/api-client'

/** The `/dashboard/mapping` route: the sortable, filterable path-to-variable table. */
export default function MappingPage() {
  const mapping = useQuery({ queryKey: ['config', 'mapping'], queryFn: getMapping })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-mono text-2xl font-semibold text-[rgba(255,255,255,0.9)]">
            Mapping Explorer
          </h1>
          <p className="text-sm text-[rgba(255,255,255,0.5)]">
            Every configuration path and the environment variable it derives from.
          </p>
        </div>
        {mapping.data !== undefined && <CopyEnvButton rows={mapping.data} />}
      </div>

      <Card>
        <CardContent className="p-4">
          {mapping.data !== undefined ? (
            <MappingTable rows={mapping.data} />
          ) : (
            <p className="text-sm text-[rgba(255,255,255,0.4)]">
              {mapping.isError ? 'Unable to load the mapping table.' : 'Loading…'}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
