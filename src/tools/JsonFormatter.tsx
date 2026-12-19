import { useMemo, useState } from 'react'
import { copyText } from '../lib/copyText'
import { formatJson } from '../lib/json'
import { actionsClass, bannerErrorClass, bannerOkClass, buttonClass, checkClass, fieldClass, inputClass, primaryButtonClass, toolbarClass } from '../ui'

const SAMPLE = `{
  "name": "Daily Coding Mate",
  "local": true,
  "tools": ["json", "uuid"]
}`

export function JsonFormatter() {
  const [input, setInput] = useState('')
  const [indent, setIndent] = useState<2 | 4>(2)
  const [sortKeys, setSortKeys] = useState(false)
  const [output, setOutput] = useState('')
  const [summary, setSummary] = useState('')
  const [error, setError] = useState('')

  const inputBytes = useMemo(() => new TextEncoder().encode(input).length, [input])
  const outputBytes = useMemo(() => new TextEncoder().encode(output).length, [output])

  function run(space: number) {
    const result = formatJson(input, space, sortKeys)
    if (!result.ok) {
      setError(result.error)
      setOutput('')
      setSummary('')
      return
    }
    setError('')
    setOutput(result.text)
    setSummary(result.summary)
  }

  async function copyOutput() {
    if (!output) return
    await copyText(output)
  }

  return (
    <div>
      <div className={toolbarClass}>
        <label className={fieldClass}>
          Indent
          <select
            className={inputClass}
            value={indent}
            onChange={(event) => setIndent(Number(event.target.value) as 2 | 4)}
          >
            <option value={2}>2 spaces</option>
            <option value={4}>4 spaces</option>
          </select>
        </label>
        <label className={checkClass}>
          <input
            type="checkbox"
            checked={sortKeys}
            onChange={(event) => setSortKeys(event.target.checked)}
          />
          Sort keys
        </label>
        <div className={actionsClass}>
          <button type="button" className={primaryButtonClass} onClick={() => run(indent)}>
            Format
          </button>
          <button type="button" className={buttonClass} onClick={() => run(0)}>
            Minify
          </button>
          <button type="button" className={buttonClass} onClick={() => copyOutput()} disabled={!output}>
            Copy
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={() => {
              setInput('')
              setOutput('')
              setSummary('')
              setError('')
            }}
          >
            Clear
          </button>
          <button type="button" className={buttonClass} onClick={() => setInput(SAMPLE)}>
            Sample
          </button>
        </div>
      </div>

      {error ? (
        <p className={bannerErrorClass} role="alert">
          {error}
        </p>
      ) : null}
      {summary ? (
        <p className={bannerOkClass} role="status">
          {summary}
          {output ? ` · ${outputBytes} bytes` : ''}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted">Input · {inputBytes} bytes</span>
          <textarea
            className="min-h-48 w-full max-w-full resize-y rounded-xl border border-line bg-code p-3.5 font-mono text-[13.5px] leading-relaxed wrap-anywhere text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-60 md:min-h-[420px]"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            placeholder='{"hello":"world"}'
            aria-label="JSON input"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted">Output</span>
          <textarea
            className="min-h-48 w-full max-w-full resize-y rounded-xl border border-line bg-code p-3.5 font-mono text-[13.5px] leading-relaxed wrap-anywhere text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-60 md:min-h-[420px]"
            value={output}
            readOnly
            spellCheck={false}
            placeholder="Formatted JSON appears here"
            aria-label="JSON output"
          />
        </label>
      </div>
    </div>
  )
}
