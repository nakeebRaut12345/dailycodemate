import { useMemo, useState } from 'react'
import { copyText } from '../lib/copyText'
import { countWords, formatWordCountSummary } from '../lib/wordCount'
import { actionsClass, buttonClass } from '../ui'

const SAMPLE = `Daily Coding Mate counts words in this browser.
Paste an essay, caption, or draft to see characters, sentences, and reading time.

Nothing is uploaded.`

const textareaClass =
  'min-h-48 w-full max-w-full resize-y rounded-xl border border-line bg-code p-3.5 text-[15px] leading-relaxed wrap-anywhere text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-60 md:min-h-[360px]'

const statCards = [
  ['words', 'Words'],
  ['characters', 'Characters'],
  ['charactersNoSpaces', 'Without spaces'],
  ['sentences', 'Sentences'],
  ['paragraphs', 'Paragraphs'],
  ['lines', 'Lines'],
  ['uniqueWords', 'Unique words'],
  ['readingMinutes', 'Min read time'],
] as const

export function WordCounter() {
  const [input, setInput] = useState('')
  const stats = useMemo(() => countWords(input), [input])

  async function copySummary() {
    if (!input) return
    await copyText(formatWordCountSummary(stats))
  }

  return (
    <div>
      <div className={`${actionsClass} mb-4`}>
        <button type="button" className={buttonClass} onClick={() => copySummary()} disabled={!input}>
          Copy
        </button>
        <button type="button" className={buttonClass} onClick={() => setInput('')} disabled={!input}>
          Clear
        </button>
        <button type="button" className={buttonClass} onClick={() => setInput(SAMPLE)}>
          Sample
        </button>
      </div>

      <p className="mb-4 text-sm text-muted">Counts update as you type. The text stays in this browser.</p>

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {statCards.map(([key, label]) => (
          <div key={key} className="rounded-xl border border-line bg-panel px-3 py-3">
            <p className="text-[12px] font-semibold tracking-wide text-muted uppercase">{label}</p>
            <p className="mt-1 font-mono text-2xl tracking-tight text-ink">{stats[key]}</p>
          </div>
        ))}
      </div>

      <label className="flex min-w-0 flex-col gap-2">
        <span className="text-[13px] text-muted">Text</span>
        <textarea
          className={textareaClass}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Paste or type text to count"
          aria-label="Text to count"
        />
      </label>
    </div>
  )
}
