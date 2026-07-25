/**
 * @fileoverview Renders a completed Boot Lab run: the exit class badge,
 * duration, the captured report in a terminal block, the detected issue
 * codes, and the machine-checked proof chips.
 * @layer components/boot-lab
 */

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TerminalBlock } from '@/components/boot-lab/terminal-block'
import type { BootLabRunView } from '@/lib/api-client'

interface RunResultPanelProps {
  readonly result: BootLabRunView
}

/** Map a run outcome to its badge variant and label. */
function outcomeBadge(outcome: BootLabRunView['outcome']): {
  variant: 'default' | 'destructive' | 'secondary'
  label: string
} {
  if (outcome === 'success') return { variant: 'default', label: 'success' }
  if (outcome === 'validation-failure')
    return { variant: 'destructive', label: 'validation failure' }
  return { variant: 'secondary', label: 'infrastructure' }
}

/**
 * Render a completed Boot Lab run's result panel.
 *
 * @param props - The component props.
 * @param props.result - The completed run's response view.
 */
export function RunResultPanel({ result }: RunResultPanelProps) {
  const outcome = outcomeBadge(result.outcome)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Run result</CardTitle>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Badge variant={outcome.variant}>{outcome.label}</Badge>
          <span className="font-mono text-sm text-[rgba(255,255,255,0.5)]">
            exit {result.exitCode ?? 'signal'} · {result.durationMs.toFixed(1)} ms
          </span>
          {result.timedOut && <Badge variant="outline">timed out</Badge>}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-1.5">
          {result.detectedCodes.map((code) => (
            <Badge key={code} variant="secondary">
              {code}
            </Badge>
          ))}
          {result.proofs.expectedCodesMatched && (
            <Badge variant="outline">expected codes matched</Badge>
          )}
          {result.proofs.plantedSecretAbsent === true && (
            <Badge variant="outline">planted value absent</Badge>
          )}
        </div>

        {result.reportText !== undefined && <TerminalBlock text={result.reportText} />}
      </CardContent>
    </Card>
  )
}
