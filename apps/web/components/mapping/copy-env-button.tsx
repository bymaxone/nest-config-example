/**
 * @fileoverview Copies the mapping-derived `.env` skeleton to the clipboard.
 * @layer components/mapping
 */

'use client'

import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { generateEnvSkeleton } from '@/lib/env-export'
import type { MappingRow } from '@/lib/api-client'

interface CopyEnvButtonProps {
  /** The mapping rows to render into a `.env` skeleton before copying. */
  readonly rows: readonly MappingRow[]
}

/**
 * Render a button that copies the mapping rows' `.env` skeleton to the clipboard.
 *
 * @param props - The component props.
 * @param props.rows - The mapping rows to render into a skeleton.
 */
export function CopyEnvButton({ rows }: CopyEnvButtonProps) {
  async function handleClick() {
    try {
      await navigator.clipboard.writeText(generateEnvSkeleton(rows))
      toast.success('Copied the .env skeleton to the clipboard.')
    } catch {
      toast.error('Unable to copy to the clipboard.')
    }
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={() => void handleClick()}>
      Copy as .env
    </Button>
  )
}
