import { useEffect, useMemo, useState } from 'react'
import { Controls } from './components/Controls'
import { EditorPanel } from './components/EditorPanel'
import { ExpressionPanel } from './components/ExpressionPanel'
import { Header } from './components/Header'
import { HistoryPanel } from './components/HistoryPanel'
import { LearningPanel } from './components/LearningPanel'
import { VizPanel } from './components/VizPanel'
import { createSession, EXAMPLES, type ExampleProgram, type Session } from './lang'

export default function App() {
  const [example, setExample] = useState<ExampleProgram>(EXAMPLES[0]!)
  const [code, setCode] = useState(EXAMPLES[0]!.code)
  const [session, setSession] = useState<Session | null>(() => createSession(EXAMPLES[0]!.code))
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(700)

  const snapshot = session?.snapshots[index] ?? null
  const total = session?.snapshots.length ?? 0

  const concept = useMemo(() => {
    const match = EXAMPLES.find((item) => item.code.trim() === code.trim())
    return match?.concept ?? 'Call-by-value, leftmost-innermost: arguments reduce fully before application.'
  }, [code])

  function run(source = code) {
    const next = createSession(source)
    setSession(next)
    setIndex(0)
    setPlaying(false)
  }

  function handleExample(next: ExampleProgram) {
    setExample(next)
    setCode(next.code)
    run(next.code)
  }

  useEffect(() => {
    if (!playing || !session) return
    const lastIndex = session.snapshots.length - 1
    if (index >= lastIndex) return
    const timer = window.setTimeout(() => {
      const nextIndex = Math.min(index + 1, lastIndex)
      setIndex(nextIndex)
      if (nextIndex === lastIndex) setPlaying(false)
    }, speed)
    return () => window.clearTimeout(timer)
  }, [playing, index, session, speed])

  return (
    <div className="min-h-svh bg-[#101012] text-stone-200">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,_rgba(255,122,61,0.14),_transparent_58%)]" />
      <div className="relative mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-4 sm:px-6">
        <Header />
        <div className="grid gap-4 xl:grid-cols-[minmax(280px,0.9fr)_minmax(320px,1.2fr)_minmax(260px,0.9fr)]">
          <EditorPanel
            code={code}
            exampleId={example.id}
            concept={concept}
            onCodeChange={(value) => {
              setCode(value)
              setExample(
                EXAMPLES.find((item) => item.code.trim() === value.trim()) ?? {
                  ...example,
                  id: 'custom',
                  title: 'Custom',
                  code: value,
                },
              )
            }}
            onExample={handleExample}
            onRun={() => run()}
            onClear={() => {
              setCode('')
              setSession(null)
              setIndex(0)
              setPlaying(false)
              setExample({ ...EXAMPLES[0]!, id: 'custom', title: 'Custom', code: '' })
            }}
          />
          <ExpressionPanel
            snapshot={snapshot}
            total={total}
            errorText={session?.errorText ?? null}
          />
          <VizPanel snapshot={snapshot} />
        </div>
        <Controls
          index={index}
          total={total}
          playing={playing}
          speed={speed}
          canStep={Boolean(session) && total > 0}
          onPrev={() => {
            setPlaying(false)
            setIndex((current) => Math.max(0, current - 1))
          }}
          onNext={() => {
            setPlaying(false)
            setIndex((current) => Math.min(total - 1, current + 1))
          }}
          onTogglePlay={() => setPlaying((value) => !value)}
          onReset={() => {
            setPlaying(false)
            setIndex(0)
          }}
          onSpeed={setSpeed}
        />
        <HistoryPanel snapshots={session?.snapshots ?? []} index={index} onSelect={setIndex} />
        <LearningPanel session={session} index={index} onJump={setIndex} />
        <footer className="pb-4 text-center text-[11px] uppercase tracking-[0.18em] text-stone-600">
          Syntax Error 2026 · Functional Programming Track · Browser-only interpreter
        </footer>
      </div>
    </div>
  )
}
