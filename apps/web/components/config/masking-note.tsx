/**
 * @fileoverview The honest-boundary callout, spec §9's masking policy rendered
 * on the Overview page so readers never attribute this application's display
 * masking to the library itself.
 * @layer components/config
 */

import { Card, CardContent } from '@/components/ui/card'

/**
 * Render the masking-policy callout.
 *
 * The text below is the spec's masking-policy note, rendered verbatim on the
 * page: the configuration validation library's only value-related guarantee
 * is that its validation error reports never contain values. Displaying this
 * valid, running configuration at all is this application's own choice, and
 * masking the leaves it classifies as secrets (`auth.jwtSecret`) is done
 * here, in this app's own `mask.ts`, not by the library.
 */
export function MaskingNote() {
  return (
    <Card>
      <CardContent className="p-4 text-sm text-[rgba(255,255,255,0.6)]">
        <p>
          <strong className="text-[rgba(255,255,255,0.85)]">Masking is application policy.</strong>{' '}
          The library&apos;s guarantee is that error reports never contain values. Displaying the
          valid, running configuration is this application&apos;s own choice; this dashboard masks
          leaves the app marks as secrets (<code className="font-mono">auth.jwtSecret</code>) via
          its own <code className="font-mono">mask.ts</code>, not a feature of the underlying
          configuration validation library.
        </p>
      </CardContent>
    </Card>
  )
}
