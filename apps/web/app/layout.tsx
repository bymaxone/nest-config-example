/**
 * @fileoverview Root layout: HTML shell, font loading, and the global provider
 * boundary.
 *
 * Uses Geist Sans + Geist Mono, matching the shared Bymax design system. The
 * theme is forced dark (`className="dark"` on `<html>`; there is no light-mode
 * toggle, per the design system). The client provider boundary lives in
 * `app/providers.tsx` so this server component stays free of `'use client'`.
 *
 * The dashboard chrome is deliberately not applied here: the public landing
 * page at `/` renders full-bleed, so the topbar and sidebar belong to
 * `app/dashboard/layout.tsx` instead.
 * @layer layouts
 */

import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'

import './globals.css'
import Providers from './providers'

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
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
