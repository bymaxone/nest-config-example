/**
 * @fileoverview The Access Playground page: the typed-access runners (`get`,
 * `has`), the annotated tree, and the immutability mutation probe.
 * @layer app
 */

'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import { AllTree } from '@/components/access/all-tree'
import { GetRunner } from '@/components/access/get-runner'
import { HasRunner } from '@/components/access/has-runner'
import { MutateCard } from '@/components/access/mutate-card'
import { PathPicker } from '@/components/access/path-picker'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getMapping } from '@/lib/api-client'

/** The `/dashboard/access` route: the get/has runners, the annotated tree, and the mutation probe. */
export default function AccessPage() {
  const mapping = useQuery({ queryKey: ['config', 'mapping'], queryFn: getMapping })
  const [path, setPath] = useState<string | undefined>(undefined)
  const selectedPath = path ?? mapping.data?.[0]?.path

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-mono text-2xl font-semibold text-[rgba(255,255,255,0.9)]">
          Access Playground
        </h1>
        <p className="text-sm text-[rgba(255,255,255,0.5)]">
          Typed dot-path access, presence checks, and the deep-freeze immutability probe.
        </p>
      </div>

      {mapping.data !== undefined && selectedPath !== undefined && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">get / has</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <PathPicker rows={mapping.data} value={selectedPath} onChange={setPath} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <GetRunner path={selectedPath} />
              <HasRunner path={selectedPath} />
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Annotated tree</CardTitle>
        </CardHeader>
        <CardContent>
          <AllTree />
        </CardContent>
      </Card>

      <MutateCard />
    </div>
  )
}
