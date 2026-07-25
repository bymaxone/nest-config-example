/**
 * @fileoverview Client provider tree: the TanStack Query client and the toast
 * system.
 *
 * Mounted by `app/dashboard/layout.tsx`, not by the root layout, so it is the
 * only `'use client'` boundary above the dashboard and the public landing page
 * stays outside it. Every dashboard page's server state (health, config tree,
 * mapping, access, Boot Lab runs, strict metadata, cookbook recipes) is fetched
 * through this single `QueryClient`, polling only: this project never opens a
 * WebSocket.
 * @layer providers
 */

'use client'

import { useState, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { Toaster } from '@/components/ui/sonner'

interface ProvidersProps {
  /** Page or nested layout content rendered inside the provider tree. */
  children: ReactNode
}

/**
 * Root client provider wiring the query client and the toast system.
 *
 * The `QueryClient` is created once per browser session via `useState`'s lazy
 * initializer, so React strict-mode double-invocation never produces two
 * clients. Queries default to a short stale time and no refetch-on-focus,
 * since every page that needs fresher data opts into its own polling interval.
 *
 * @param props - The provider props.
 * @param props.children - Page or nested layout content.
 */
export default function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  )

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster />
    </QueryClientProvider>
  )
}
