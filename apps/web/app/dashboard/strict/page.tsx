/**
 * @fileoverview The Strict Mode page: the `strict: false` vs `strict: true`
 * contrast, driven through the Boot Lab's `valid` and `strict-unknown`
 * scenarios.
 * @layer app
 */

'use client'

import { useQuery } from '@tanstack/react-query'

import { ContrastRunner } from '@/components/strict/contrast-runner'
import { Card, CardContent } from '@/components/ui/card'
import { getStrictScenarios } from '@/lib/api-client'

/** The `/dashboard/strict` route: the strict-mode explanation and the side-by-side contrast. */
export default function StrictPage() {
  const strict = useQuery({ queryKey: ['strict', 'scenarios'], queryFn: getStrictScenarios })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-mono text-2xl font-semibold text-[rgba(255,255,255,0.9)]">
          Strict Mode
        </h1>
        <p className="text-sm text-[rgba(255,255,255,0.5)]">
          Whether an unrecognized environment variable is tolerated or rejected is an opt-in choice
          this application makes at registration time.
        </p>
      </div>

      {strict.data !== undefined && (
        <>
          <Card>
            <CardContent className="p-4 text-sm text-[rgba(255,255,255,0.6)]">
              {strict.data.explanation}
            </CardContent>
          </Card>

          <ContrastRunner
            validScenarioId={strict.data.contrastScenarioId}
            strictScenarioId={strict.data.strictScenarioId}
          />
        </>
      )}

      {strict.isError && (
        <Card>
          <CardContent className="p-4 text-sm text-[rgba(255,255,255,0.5)]">
            Unable to load the strict-mode metadata.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
