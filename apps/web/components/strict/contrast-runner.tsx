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
import type { BootLabRunView, ProbeIssueCode } from '@/lib/api-client'

/** The issue code the strict side is expected to detect. */
const UNKNOWN_KEY_CODE: ProbeIssueCode = 'BYMAX_CONFIG_UNKNOWN_KEY'

interface ContrastColumnProps {
  readonly heading: string
  readonly caption: string
  readonly result: BootLabRunView
  /** The issue code to highlight in this column's heading, when detected. */
  readonly highlightCode?: ProbeIssueCode
}

/** One side of the contrast: a short explanation card plus the run's result panel. */
function ContrastColumn({ heading, caption, result, highlightCode }: ContrastColumnProps) {
  const isHighlighted = highlightCode !== undefined && result.detectedCodes.includes(highlightCode)

  return (
    /*
     * A subgrid of two rows keeps both columns' explanation cards the same
     * height and their result panels on the same baseline, whatever the
     * heading wraps to.
     */
    <div className="grid gap-2 lg:row-span-2 lg:grid-rows-subgrid">
      <Card className={isHighlighted ? 'border-[rgba(255,98,36,0.4)]' : ''}>
        <CardHeader className="pb-2">
          {/* The heading quotes the registration's literal option, so it keeps
              its own case rather than the muted section-label default. */}
          <CardTitle className="flex flex-col items-start gap-1.5 text-sm normal-case tracking-normal text-[rgba(255,255,255,0.6)]">
            {heading}
            {isHighlighted && <Badge variant="destructive">{highlightCode}</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 text-xs text-[rgba(255,255,255,0.4)]">{caption}</CardContent>
      </Card>
      <RunResultPanel result={result} />
    </div>
  )
}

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
      <Button
        type="button"
        size="sm"
        onClick={run}
        disabled={status === 'running'}
        className="w-fit"
      >
        Run the contrast
      </Button>

      {status === 'error' && errorMessage !== undefined && (
        <p className="text-sm text-[rgba(255,120,120,0.8)]">{errorMessage}</p>
      )}

      {result !== undefined && (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:grid-rows-[auto_auto]">
          <ContrastColumn
            heading="strict: false (this app's default)"
            caption="An unrecognized environment variable is tolerated."
            result={result.valid}
          />
          <ContrastColumn
            heading="strict: true (opted in)"
            caption="The same unrecognized variable is now rejected."
            result={result.strictUnknown}
            highlightCode={UNKNOWN_KEY_CODE}
          />
        </div>
      )}
    </div>
  )
}
