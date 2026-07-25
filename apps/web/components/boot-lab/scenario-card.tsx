/**
 * @fileoverview A single Boot Lab scenario card: title, description, the
 * expected exit class and issue-code badges, and a strict-mode chip.
 * @layer components/boot-lab
 */

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { ScenarioView } from '@/lib/api-client'

interface ScenarioCardProps {
  readonly scenario: ScenarioView
  /** Whether this scenario is the one currently selected/running. */
  readonly selected: boolean
  /** Whether the run action is disabled (another run is in progress). */
  readonly disabled: boolean
  readonly onRun: (scenarioId: string) => void
}

/**
 * Render one scenario as a card with its expected-outcome badges and a run action.
 *
 * @param props - The component props.
 */
export function ScenarioCard({ scenario, selected, disabled, onRun }: ScenarioCardProps) {
  return (
    // A column layout with the badge row pushed apart from the action keeps the
    // run button on the card's baseline, so cards in the same grid row align
    // however many badges each one carries.
    <Card className={cn('flex h-full flex-col', selected && 'border-[rgba(255,98,36,0.4)]')}>
      <CardHeader>
        {/* The scenario name is content, so it keeps its own case and weight
            rather than the muted section-label default. */}
        <CardTitle className="text-base normal-case tracking-tight text-[rgba(255,255,255,0.9)]">
          {scenario.title}
        </CardTitle>
        <p className="text-sm text-[rgba(255,255,255,0.5)]">{scenario.description}</p>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <Badge variant={scenario.expected.exitClass === 'success' ? 'default' : 'destructive'}>
            {scenario.expected.exitClass}
          </Badge>
          {scenario.strict && <Badge variant="outline">strict</Badge>}
          {scenario.plantsSecret && <Badge variant="outline">plants secret</Badge>}
          {scenario.expected.issueCodes.map((code) => (
            <Badge key={code} variant="secondary">
              {code}
            </Badge>
          ))}
        </div>
        <Button
          type="button"
          size="sm"
          disabled={disabled}
          onClick={() => onRun(scenario.id)}
          className="w-fit"
        >
          Run scenario
        </Button>
      </CardContent>
    </Card>
  )
}
