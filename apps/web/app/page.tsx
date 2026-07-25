/**
 * @fileoverview Landing page — public entry point of nest-config-example.
 *
 * Mirrors the landing surface of the sibling `nest-auth-example` so every
 * reference app reads as one product: dark background with three ambient glow
 * layers, an orange brand gradient headline, glassmorphism feature cards, and
 * pill CTA buttons. Only the copy differs, because the library demonstrated
 * here is the configuration validator rather than the auth package.
 *
 * This is a pure server component — the landing surface needs no client-side
 * JavaScript, so it renders outside the dashboard shell and its providers.
 * @layer app
 */

import Link from 'next/link'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/** One feature card rendered in the coverage grid. */
interface Feature {
  readonly icon: React.ReactNode
  readonly badge: string
  readonly title: string
  readonly description: string
}

/** The library capabilities the dashboard demonstrates, in reading order. */
const FEATURES: readonly Feature[] = [
  {
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 3v10m0 4h.01M12 3a9 9 0 1 1 0 18a9 9 0 0 1 0-18z"
          stroke="#ff6224"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    badge: 'Core',
    title: 'Fail-fast at boot',
    description:
      'The whole environment is validated once, before the first request. A malformed value aborts startup with a non-zero exit code instead of surfacing as a runtime error hours later.',
  },
  {
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M8 6l-5 6 5 6M16 6l5 6-5 6M13 4l-2 16"
          stroke="#ff6224"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    badge: 'Types',
    title: 'Typed dot-path access',
    description:
      'A Zod schema becomes a typed configuration object. `get("server.port")` infers its own return type from the path, and an unknown path is a compile error rather than an undefined at runtime.',
  },
  {
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 2l8 4v6c0 5-3.4 8.5-8 10c-4.6-1.5-8-5-8-10V6l8-4z"
          stroke="#ff6224"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M9 12l2 2l4-4" stroke="#ff6224" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    badge: 'Security',
    title: 'Value-free reports',
    description:
      'Every violation is aggregated into a single report naming the variable and the constraint it broke — never the value. A planted secret in a rejected source appears nowhere in the output.',
  },
  {
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="11" width="18" height="11" rx="2" stroke="#ff6224" strokeWidth="1.5" />
        <path
          d="M7 11V7a5 5 0 0 1 10 0v4"
          stroke="#ff6224"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
    badge: 'Immutability',
    title: 'Deep-frozen config',
    description:
      'The resolved configuration is frozen all the way down. A write to a nested leaf throws a TypeError at runtime, not just a readonly complaint from the compiler.',
  },
  {
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 9v4m0 4h.01M10.3 3.9L2.4 17a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"
          stroke="#ff6224"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    badge: 'Strict',
    title: 'Strict mode',
    description:
      'Opt in and a variable matching a namespace prefix but declaring no leaf becomes an unknown-key failure. Opt out and it is tolerated. The choice is registration-time and visible on screen.',
  },
  {
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M9 3v6l-5 9a2 2 0 0 0 1.8 3h12.4a2 2 0 0 0 1.8-3l-5-9V3M8 3h8M7.5 15h9"
          stroke="#ff6224"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    badge: 'Testing',
    title: 'Testing subpath',
    description:
      'A dedicated `./testing` entry point builds a validated, frozen configuration from the real schema with selective overrides — no process environment, no test-runner dependency.',
  },
]

/** The `/` route: the public landing surface. */
export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0a0a0a]">
      {/* ── Ambient glow layers (decorative only) ── */}
      <div
        aria-hidden="true"
        className="animate-glow-float pointer-events-none fixed -left-32 -top-32 h-[500px] w-[500px] rounded-full bg-[#ff6224] opacity-[0.08] blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="animate-glow-drift pointer-events-none fixed -right-20 -top-20 h-[400px] w-[400px] rounded-full bg-[#60a5fa] opacity-[0.06] blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-16 left-1/2 h-[350px] w-[350px] -translate-x-1/2 rounded-full bg-[#f97316] opacity-[0.04] blur-[120px]"
      />

      <main className="relative z-10">
        {/* ── Hero ── */}
        <section className="flex min-h-screen flex-col items-center justify-center px-4 py-24 text-center">
          <div className="flex max-w-3xl flex-col items-center gap-6">
            <div
              className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl border border-[rgba(255,98,36,0.3)] bg-[rgba(255,98,36,0.15)]"
              aria-hidden="true"
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2L2 7l10 5 10-5-10-5ZM2 17l10 5 10-5M2 12l10 5 10-5"
                  stroke="#ff6224"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <h1 className="animate-fade-in bg-gradient-to-r from-[#ff6224] to-amber-200 bg-clip-text font-mono text-4xl font-bold leading-tight tracking-tight text-transparent md:text-5xl lg:text-6xl">
              nest-config-example
            </h1>

            <p className="max-w-xl font-sans text-base leading-relaxed text-[rgba(255,255,255,0.7)] md:text-lg">
              A runnable reference application demonstrating every feature of{' '}
              <span className="font-mono text-[#ff6224]">@bymax-one/nest-config</span> — end-to-end,
              from the NestJS API that validates its own environment to this Next.js dashboard.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg">
                <Link href="/dashboard">Open the dashboard</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <a
                  href="https://github.com/bymaxone/nest-config"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View library
                </a>
              </Button>
            </div>
          </div>

          <div className="absolute bottom-8 flex flex-col items-center gap-1.5 text-xs uppercase tracking-widest text-[rgba(255,255,255,0.4)]">
            <span>scroll</span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M8 3v10M3 8l5 5 5-5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </section>

        {/* ── Features grid ── */}
        <section id="features" className="px-4 py-24">
          <div className="mx-auto max-w-6xl">
            <div className="mb-14 text-center">
              <h2 className="mb-3 font-mono text-3xl font-bold text-white">Feature coverage</h2>
              <p className="font-sans text-[rgba(255,255,255,0.6)]">
                Every public export of the library, demonstrated in a running app.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <Card
                  key={feature.title}
                  className="group transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_0_32px_rgba(255,98,36,0.12)]"
                >
                  <CardHeader>
                    <div className="mb-3 flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[rgba(255,98,36,0.3)] bg-[rgba(255,98,36,0.12)]">
                        {feature.icon}
                      </div>
                      <Badge variant="outline" className="text-[rgba(255,255,255,0.5)]">
                        {feature.badge}
                      </Badge>
                    </div>
                    <CardTitle className="text-base normal-case tracking-tight text-[rgba(255,255,255,0.9)]">
                      {feature.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="leading-relaxed text-[rgba(255,255,255,0.55)]">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="px-4 py-24 text-center">
          <div className="mx-auto max-w-xl">
            <h2 className="mb-4 font-mono text-3xl font-bold text-white">Ready to explore?</h2>
            <p className="mb-8 font-sans text-[rgba(255,255,255,0.6)]">
              Read the live configuration, trace every variable back to its path, then break the
              environment on purpose in the Boot Lab and watch the process refuse to start.
            </p>
            <Button asChild size="lg">
              <Link href="/dashboard">Open the dashboard</Link>
            </Button>
          </div>
        </section>

        {/* ── Footer ── */}
        <footer className="border-t border-[rgba(255,255,255,0.06)] px-4 py-8 text-center font-mono text-xs text-[rgba(255,255,255,0.3)]">
          <p>
            nest-config-example — reference implementation for{' '}
            <a
              href="https://github.com/bymaxone/nest-config"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#ff6224] hover:underline"
            >
              @bymax-one/nest-config
            </a>
          </p>
        </footer>
      </main>
    </div>
  )
}
