import { Eraser, Play } from 'lucide-react'
import { EXAMPLES, type ExampleProgram } from '../lang'

type Props = {
  code: string
  exampleId: string
  concept: string
  onCodeChange: (value: string) => void
  onExample: (example: ExampleProgram) => void
  onRun: () => void
  onClear: () => void
}

export function EditorPanel({
  code,
  exampleId,
  concept,
  onCodeChange,
  onExample,
  onRun,
  onClear,
}: Props) {
  return (
    <section className="flex min-h-0 flex-col rounded-2xl border border-white/8 bg-[#17171a]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <div className="flex items-center justify-between gap-3 border-b border-white/8 px-4 py-3">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">Source</h2>
          <p className="mt-0.5 text-sm text-stone-500">Edit, then run the real interpreter</p>
        </div>
        <select
          value={EXAMPLES.some((item) => item.id === exampleId) ? exampleId : 'custom'}
          onChange={(event) => {
            const example = EXAMPLES.find((item) => item.id === event.target.value)
            if (example) onExample(example)
          }}
          className="max-w-[55%] rounded-lg border border-white/10 bg-[#101012] px-2 py-1.5 font-mono text-xs text-stone-200"
        >
          {!EXAMPLES.some((item) => item.id === exampleId) ? (
            <option value="custom">Custom program</option>
          ) : null}
          {EXAMPLES.map((example) => (
            <option key={example.id} value={example.id}>
              {example.title}
            </option>
          ))}
        </select>
      </div>
      <textarea
        value={code}
        onChange={(event) => onCodeChange(event.target.value)}
        spellCheck={false}
        className="min-h-44 flex-1 resize-none bg-transparent px-4 py-3 font-mono text-[13px] leading-6 text-orange-50 placeholder:text-stone-600"
        placeholder="let inc = \x -> x + 1 in inc 4"
      />
      <p className="border-t border-white/6 px-4 py-2 text-xs leading-5 text-stone-500">{concept}</p>
      <div className="flex gap-2 px-4 pb-4">
        <button
          type="button"
          onClick={onRun}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-orange-500 to-orange-600 px-3 py-2 text-sm font-semibold text-stone-950 transition hover:brightness-110"
        >
          <Play className="h-4 w-4" />
          Run
        </button>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-stone-300 transition hover:bg-white/5"
        >
          <Eraser className="h-4 w-4" />
          Clear
        </button>
      </div>
    </section>
  )
}
