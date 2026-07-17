/**
 * @fileoverview The Overview page: the dashboard's home route.
 * @layer app
 */

export default function Page() {
  return (
    <div className="space-y-2">
      <h1 className="font-mono text-2xl font-semibold text-[rgba(255,255,255,0.9)]">Overview</h1>
      <p className="text-sm text-[rgba(255,255,255,0.5)]">
        The health strip, masked configuration tree, and environment table render here.
      </p>
    </div>
  )
}
