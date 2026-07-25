/**
 * @fileoverview Fixed top bar for the dashboard shell.
 *
 * Visual style mirrors the shared Bymax design system: dark glass
 * (`rgba(10,10,10,0.85)` + `backdrop-blur-md`), a 1px bottom border, the brand
 * mark on the left, and the mobile hamburger plus the live API status chip on
 * the right. Height: 64px, fixed above the sidebar on every screen size.
 * @layer components/layout
 */

'use client'

import { Menu } from 'lucide-react'

import { ApiStatusChip } from '@/components/layout/api-status-chip'
import { Button } from '@/components/ui/button'

interface TopbarProps {
  /** Called when the hamburger button is pressed to toggle the sidebar. */
  onMenuOpen: () => void
}

/**
 * Fixed top bar: brand identity (left) plus the API status chip (right).
 *
 * @param props - The topbar props.
 * @param props.onMenuOpen - Handler invoked by the mobile hamburger button.
 */
export function Topbar({ onMenuOpen }: TopbarProps) {
  return (
    <header className="z-200 fixed left-0 right-0 top-0 flex h-16 items-center justify-between border-b border-[rgba(255,255,255,0.07)] bg-[rgba(10,10,10,0.85)] px-4 backdrop-blur-md lg:px-6">
      {/* ── Left: brand ── */}
      {/* `min-w-0` lets the brand name truncate rather than wrap out of the
          fixed 64px bar on a narrow viewport. */}
      <div className="flex min-w-0 items-center gap-3">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[rgba(255,98,36,0.4)] bg-[rgba(255,98,36,0.15)]"
          aria-hidden="true"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 2L2 7l10 5 10-5-10-5ZM2 17l10 5 10-5M2 12l10 5 10-5"
              stroke="#ff6224"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <span className="bg-linear-to-r select-none truncate from-[#ff6224] to-amber-200 bg-clip-text font-mono text-sm font-bold leading-tight text-transparent">
          nest-config-example
        </span>
      </div>

      {/* ── Right: hamburger (mobile) + API status ── */}
      <div className="flex shrink-0 items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open navigation menu"
          className="flex lg:hidden"
          onClick={onMenuOpen}
        >
          <Menu className="h-4 w-4 text-[rgba(255,255,255,0.7)]" />
        </Button>

        <ApiStatusChip />
      </div>
    </header>
  )
}
