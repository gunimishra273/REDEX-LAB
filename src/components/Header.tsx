import { Lambda } from 'lucide-react'

export function Header() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 px-5 py-4">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-linear-to-br from-orange-400 to-orange-700 shadow-[0_0_24px_rgba(255,122,61,0.35)]">
          <Lambda className="h-6 w-6 text-stone-950" strokeWidth={2.4} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-[0.18em] text-stone-100">REDEX LAB</h1>
            <span className="rounded-full border border-orange-400/30 bg-orange-400/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-orange-300">
              Live
            </span>
          </div>
          <p className="text-sm text-stone-400">Watch every reduction. One redex at a time.</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-stone-500">
        <span className="rounded-full border border-white/8 bg-white/4 px-3 py-1 text-stone-300">
          Haskell-like
        </span>
        <span className="rounded-full border border-white/8 bg-white/4 px-3 py-1">Call-by-value</span>
        <span className="rounded-full border border-white/8 bg-white/4 px-3 py-1">Small-step</span>
      </div>
    </header>
  )
}
