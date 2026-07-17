/**
 * @fileoverview Runs the same source once non-strict and once strict, side by
 * side, so the `BYMAX_CONFIG_UNKNOWN_KEY` rejection is visible next to the
 * pass it contrasts against.
 * @layer components/strict
 */

'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { RunResultPanel } from '@/components/boot-lab/run-result-panel'
import { useStrictContrast } from '@/hooks/use-strict-contrast'

/** The issue code the strict side is expected to detect. */
const UNKNOWN_KEY_CODE = 'BYMAX_CONFIG_UNKNOWN_KEY'

interface ContrastRunnerProps {
  readonly validScenarioId: string
  readonly strictScenarioId: string
}

/**
 * Render the strict/non-strict contrast runner and its side-by-side results.
 *
 * @param props - The component props.
 * @param props.validScenarioId - The non-strict (contrast) scenario id.
 * @param props.strictScenarioId - The strict scenario id.
 */
export function ContrastRunner({ validScenarioId, strictScenarioId }: ContrastRunnerProps) {
  const { status, result, errorMessage, run } = useStrictContrast(validScenarioId, strictScenarioId)

  return (
    <div className="space-y-4">
      <Button type="button" onClick={run} disabled={status === 'running'} className="w-fit">
        Run the contrast
      </Button>

      {status === 'error' && errorMessage !== undefined && (
        <p className="text-sm text-[rgba(255,120,120,0.8)]">{errorMessage}</p>
      )}

      {result !== undefined && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-[rgba(255,255,255,0.6)]">
                  strict: false (this app&apos;s default)
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 text-xs text-[rgba(255,255,255,0.4)]">
                An unrecognized environment variable is tolerated.
              </CardContent>
            </Card>
            <RunResultPanel result={result.valid} />
          </div>

          <div className="space-y-2">
            <Card
              className={
                result.strictUnknown.detectedCodes.includes(UNKNOWN_KEY_CODE)
                  ? 'border-[rgba(255,98,36,0.4)]'
                  : ''
              }
            >
              <CardHeader accent className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm text-[rgba(255,255,255,0.6)]">
                  strict: true (opted in)
                  {result.strictUnknown.detectedCodes.includes(UNKNOWN_KEY_CODE) && (
                    <Badge variant="destructive">{UNKNOWN_KEY_CODE}</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 text-xs text-[rgba(255,255,255,0.4)]">
                The same unrecognized variable is now rejected.
              </CardContent>
            </Card>
            <RunResultPanel result={result.strictUnknown} />
          </div>
        </div>
      )}
    </div>
  )
}
