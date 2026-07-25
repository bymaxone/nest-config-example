/**
 * @fileoverview Dashboard layout: applies the app chrome to every route under
 * `/dashboard`.
 *
 * The topbar, sidebar and ambient glow live here rather than in the root layout
 * so the public landing page at `/` can render full-bleed without them.
 * @layer layouts
 */

import { AppShell } from '@/components/layout/app-shell'

interface DashboardLayoutProps {
  /** Dashboard page content rendered in the main column. */
  children: React.ReactNode
}

/**
 * Wrap every dashboard route in the shared app shell.
 *
 * @param props - The layout props.
 * @param props.children - Dashboard page content.
 */
export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return <AppShell>{children}</AppShell>
}
