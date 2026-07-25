/**
 * @fileoverview Fetches and renders the Access page's annotated tree
 * (`GET /access/all`), reusing {@link ConfigTree}'s annotated-leaf rendering.
 * @layer components/access
 */

'use client'

import { useQuery } from '@tanstack/react-query'

import { ConfigTree } from '@/components/config/config-tree'
import { getAccessAll } from '@/lib/api-client'

/** Render the annotated configuration tree, or a loading/error placeholder. */
export function AllTree() {
  const tree = useQuery({ queryKey: ['access', 'all'], queryFn: getAccessAll })

  if (tree.data === undefined) {
    return (
      <p className="text-sm text-[rgba(255,255,255,0.4)]">
        {tree.isError ? 'Unable to load the annotated tree.' : 'Loading…'}
      </p>
    )
  }

  return <ConfigTree tree={tree.data} />
}
