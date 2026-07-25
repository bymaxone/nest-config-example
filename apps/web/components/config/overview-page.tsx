/**
 * @fileoverview The Overview page's data composition: the health strip, the
 * masked configuration tree, the masking honest-boundary callout, and the
 * environment table. Every value is fetched live from apps/api via TanStack
 * Query; nothing here is derived from a bundled or hardcoded copy.
 * @layer components/config
 */

'use client'

import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'

import { ConfigTree } from '@/components/config/config-tree'
import { EnvTable } from '@/components/config/env-table'
import { MaskingNote } from '@/components/config/masking-note'
import { MetricTiles } from '@/components/config/metric-tiles'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getConfigMeta, getConfigTree, getHealth, getMapping } from '@/lib/api-client'

/** Poll interval for the Overview page's live queries, in milliseconds. */
const OVERVIEW_POLL_INTERVAL_MS = 15_000

/** The four live queries the Overview page renders. */
function useOverviewQueries() {
  const options = { refetchInterval: OVERVIEW_POLL_INTERVAL_MS }
  return {
    health: useQuery({ queryKey: ['health'], queryFn: getHealth, ...options }),
    meta: useQuery({ queryKey: ['config', 'meta'], queryFn: getConfigMeta, ...options }),
    tree: useQuery({ queryKey: ['config', 'tree'], queryFn: getConfigTree, ...options }),
    mapping: useQuery({ queryKey: ['config', 'mapping'], queryFn: getMapping, ...options }),
  }
}

interface LoadableSectionProps {
  readonly title: string
  readonly isReady: boolean
  readonly isError: boolean
  readonly errorMessage: string
  readonly children: ReactNode
}

/** A titled card that renders its children once ready, or a loading/error placeholder. */
function LoadableSection({
  title,
  isReady,
  isError,
  errorMessage,
  children,
}: LoadableSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {isReady ? (
          children
        ) : (
          <p className="text-sm text-[rgba(255,255,255,0.4)]">
            {isError ? errorMessage : 'Loading…'}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

/** Render the Overview page: health strip, masked tree, and environment table. */
export function OverviewPage() {
  const { health, meta, tree, mapping } = useOverviewQueries()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-mono text-2xl font-semibold text-[rgba(255,255,255,0.9)]">Overview</h1>
        <p className="text-sm text-[rgba(255,255,255,0.5)]">
          The live, validated configuration this instance booted with.
        </p>
      </div>

      <MetricTiles
        status={health.isError ? 'down' : health.data?.status}
        validationDurationMs={meta.data?.validationDurationMs}
        namespaceCount={meta.data?.namespaces.length}
        leafCount={meta.data?.leafCount}
        strict={meta.data?.strict}
      />

      <MaskingNote />

      <LoadableSection
        title="Configuration tree"
        isReady={tree.data !== undefined}
        isError={tree.isError}
        errorMessage="Unable to load the configuration tree."
      >
        {tree.data !== undefined && <ConfigTree tree={tree.data} />}
      </LoadableSection>

      <LoadableSection
        title="Environment variables"
        isReady={mapping.data !== undefined}
        isError={mapping.isError}
        errorMessage="Unable to load the mapping table."
      >
        {mapping.data !== undefined && <EnvTable rows={mapping.data} />}
      </LoadableSection>
    </div>
  )
}
