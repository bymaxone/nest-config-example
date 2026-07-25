/**
 * @fileoverview Root layout: HTML shell and font loading, nothing else.
 *
 * Uses Geist Sans + Geist Mono, matching the shared Bymax design system. The
 * theme is forced dark (`className="dark"` on `<html>`; there is no light-mode
 * toggle, per the design system).
 *
 * Neither the dashboard chrome nor the client provider tree is applied here.
 * Both belong to `app/dashboard/layout.tsx`, so the public landing page at `/`
 * renders full-bleed and stays outside the `'use client'` boundary instead of
 * shipping the query client and toast system to every visitor.
 * @layer layouts
 */

import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'

import './globals.css'

/** @see https://nextjs.org/docs/app/building-your-application/optimizing/metadata */
export const metadata: Metadata = {
  title: 'nest-config-example',
  description:
    'Reference dashboard visualizing every demonstration surface of the configuration validation API: the config tree, mapping, typed access, the Boot Lab, strict mode, and the testing cookbook.',
}

interface RootLayoutProps {
  /** Page or nested layout content. */
  children: React.ReactNode
}

/**
 * Root server component wrapping every page.
 *
 * @param props - The layout props.
 * @param props.children - Page or nested layout content.
 */
export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} dark`}
      suppressHydrationWarning
    >
      <body>{children}</body>
    </html>
  )
}
