/**
 * @fileoverview A monospace, terminal-styled block for rendering a captured
 * Boot Lab probe report verbatim. The subtle scanline overlay is decorative
 * only (`aria-hidden`); the report text itself is never re-formatted or
 * synthesized client-side.
 *
 * The report arrives already laid out in aligned columns, so the block must not
 * soft-wrap: it scrolls on both axes instead, which keeps the alignment intact
 * in a narrow container such as the side-by-side strict-mode contrast.
 * @layer components/boot-lab
 */

interface TerminalBlockProps {
  /** The captured report text, rendered exactly as the API returned it. */
  readonly text: string
}

/**
 * Render a captured report inside a terminal-styled monospace block.
 *
 * @param props - The component props.
 * @param props.text - The report text to render verbatim.
 */
export function TerminalBlock({ text }: TerminalBlockProps) {
  return (
    <div className="relative overflow-hidden rounded-lg border border-[rgba(255,255,255,0.1)] bg-black/40">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.03)_0px,rgba(255,255,255,0.03)_1px,transparent_1px,transparent_3px)]"
      />
      <pre className="relative max-h-96 overflow-auto whitespace-pre p-4 font-mono text-xs leading-relaxed text-[rgba(190,255,190,0.85)]">
        {text}
      </pre>
    </div>
  )
}
