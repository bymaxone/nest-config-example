/**
 * @fileoverview The Boot Lab page: the failure plane made visible. A scenario
 * grid, a run action per scenario, and the captured report rendered verbatim
 * once a run completes.
 * @layer app
 */

'use client'

import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'

import { RunResultPanel } from '@/components/boot-lab/run-result-panel'
import { ScenarioCard } from '@/components/boot-lab/scenario-card'
import { Card, CardContent } from '@/components/ui/card'
import type { BootLabRunStatus } from '@/hooks/use-boot-lab-run'
import { useBootLabRun } from '@/hooks/use-boot-lab-run'
import { getBootLabScenarios } from '@/lib/api-client'
import type { ScenarioView } from '@/lib/api-client'

/** Page-level messages for the run state machine's control conditions. */
const CONTROL_MESSAGES: Record<'busy' | 'disabled', string> = {
  busy: 'A probe run is already in progress. Try again once it finishes.',
  disabled: "This instance's features.bootLab flag has the Boot Lab disabled.",
}

/** Toast the run state machine's busy, disabled, and generic-error control conditions. */
function useControlToasts(status: BootLabRunStatus, errorMessage: string | undefined): void {
  useEffect(() => {
    if (status === 'busy' || status === 'disabled') {
      toast.error(CONTROL_MESSAGES[status])
    } else if (status === 'error' && errorMessage !== undefined) {
      toast.error(errorMessage)
    }
  }, [status, errorMessage])
}

interface ScenarioGridProps {
  readonly scenarios: readonly ScenarioView[]
  readonly selectedId: string | undefined
  readonly disabled: boolean
  readonly onRun: (scenarioId: string) => void
}

/** The responsive grid of scenario cards. */
function ScenarioGrid({ scenarios, selectedId, disabled, onRun }: ScenarioGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {scenarios.map((scenario) => (
        <ScenarioCard
          key={scenario.id}
          scenario={scenario}
          selected={selectedId === scenario.id}
          disabled={disabled}
          onRun={onRun}
        />
      ))}
    </div>
  )
}

/** The `/dashboard/boot-lab` route: the scenario grid, run flow, and result panel. */
export default function BootLabPage() {
  const scenarios = useQuery({ queryKey: ['boot-lab', 'scenarios'], queryFn: getBootLabScenarios })
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined)
  const { status, result, errorMessage, run } = useBootLabRun()
  useControlToasts(status, errorMessage)

  const isRunning = status === 'running' || status === 'polling'

  // The result panel renders below a tall scenario grid, so a run triggered
  // from the top of the page would otherwise complete off-screen. The scroll
  // still happens for anyone who asked the system to reduce motion; it is the
  // animation, not the destination, that is opted out of.
  const resultRef = useRef<HTMLDivElement>(null)
  const hasResult = status === 'done' && result !== undefined
  useEffect(() => {
    if (!hasResult) return
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    resultRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'nearest',
    })
  }, [hasResult])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-mono text-2xl font-semibold text-[rgba(255,255,255,0.9)]">Boot Lab</h1>
        <p className="text-sm text-[rgba(255,255,255,0.5)]">
          Each scenario spawns a short-lived probe process with an explicit, isolated environment
          and captures its real exit code and report.
        </p>
      </div>

      {scenarios.data !== undefined && (
        <ScenarioGrid
          scenarios={scenarios.data}
          selectedId={selectedId}
          disabled={isRunning}
          onRun={(scenarioId) => {
            setSelectedId(scenarioId)
            run(scenarioId)
          }}
        />
      )}

      {scenarios.isError && (
        <Card>
          <CardContent className="p-4 text-sm text-[rgba(255,255,255,0.5)]">
            Unable to load the Boot Lab scenarios. The Boot Lab may be disabled for this instance.
          </CardContent>
        </Card>
      )}

      {isRunning && (
        <Card>
          <CardContent className="p-4 text-sm text-[rgba(255,255,255,0.5)]">
            Running the probe…
          </CardContent>
        </Card>
      )}

      <div ref={resultRef}>{hasResult && <RunResultPanel result={result} />}</div>
    </div>
  )
}
