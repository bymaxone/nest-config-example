/**
 * @fileoverview The dashboard shell: fixed topbar, grouped sidebar, and the
 * main content column. Owns the mobile sidebar's open/closed state so the
 * server-rendered root layout stays free of `'use client'`.
 * @layer components/layout
 */

'use client'

import { useState, type ReactNode } from 'react'

import { Sidebar } from '@/components/layout/sidebar'
import { Topbar } from '@/components/layout/topbar'

interface AppShellProps {
  /** Page content rendered in the main column. */
  children: ReactNode
}

/**
 * Client shell composing the topbar, sidebar, and main content column.
 *
 * @param props - The shell props.
 * @param props.children - Page content.
 */
export function AppShell({ children }: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <>
      <Topbar onMenuOpen={() => setSidebarOpen(true)} />

      <div className="flex pt-16">
        <Sidebar isOpen={sidebarOpen} onNavClick={() => setSidebarOpen(false)} />

        {sidebarOpen && (
          <div
            aria-hidden="true"
            className="z-90 fixed inset-0 bg-black/50 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <main className="min-w-0 flex-1 px-6 py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </>
  )
}
