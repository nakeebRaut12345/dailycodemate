import { useState } from 'react'
import { copyText } from '../lib/copyText'
import { compareJson, formatDiffReport } from '../lib/jsonDiff'
import { actionsClass, bannerErrorClass, bannerOkClass, buttonClass, primaryButtonClass } from '../ui'
import { JsonDiffView } from './JsonDiffView'

const LEFT_SAMPLE = `{
  "name": "Daily Coding Mate",
  "local": true,
  "tools": ["json", "uuid"]
}`

const RIGHT_SAMPLE = `{
  "name": "Daily Coding Mate",
  "local": false,
  "tools": ["json", "uuid", "diff"],
  "version": 1
}`

const textareaClass =
  'min-h-48 w-full max-w-full resize-y rounded-xl border border-line bg-code p-3.5 font-mono text-[13.5px] leading-relaxed wrap-anywhere text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-60 md:min-h-[280px]'

export function JsonCompare() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [pair, setPair] = useState<{ left: unknown; right: unknown } | null>(null)
  const [report, setReport] = useState('')
  const [equal, setEqual] = useState(false)
  const [diffCount, setDiffCount] = useState(0)
  const [error, setError] = useState('')
  const [truncated, setTruncated] = useState(false)

  function compare() {
    const result = compareJson(left, right)
    if (!result.ok) {
      setError(result.error)
      setPair(null)
      setReport('')
      setEqual(false)
      setDiffCount(0)
      setTruncated(false)
      return
    }
    setError('')
    setPair({ left: result.left, right: result.right })
    setReport(formatDiffReport(result.diffs))
    setEqual(result.equal)
    setDiffCount(result.diffs.length)
    setTruncated(result.diffs.length >= 500)
  }

  async function copyReport() {
    if (!report) return
    await copyText(report)
  }

  function resetResult() {
    setPair(null)
    setReport('')
    setEqual(false)
    setDiffCount(0)
    setError('')
    setTruncated(false)
  }

  function clear() {
    setLeft('')
    setRight('')
    resetResult()
  }

  return (
    <div>
      <div className={`${actionsClass} mb-4`}>
        <button type="button" className={primaryButtonClass} onClick={compare}>
          Compare
        </button>
        <button type="button" className={buttonClass} onClick={() => copyReport()} disabled={!report}>
          Copy
        </button>
        <button type="button" className={buttonClass} onClick={clear} disabled={!left && !right && !pair && !error}>
          Clear
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={() => {
            setLeft(LEFT_SAMPLE)
            setRight(RIGHT_SAMPLE)
            resetResult()
          }}
        >
          Sample
        </button>
      </div>

      <p className="mb-4 text-sm text-muted">
        Comparison is structural. Object key order is ignored. Array order is kept. Red is the left value, green is the right value.
      </p>

      {error ? (
        <p className={bannerErrorClass} role="alert">
          {error}
        </p>
      ) : null}
      {pair && equal ? (
        <p className={bannerOkClass} role="status">
          The two JSON values are identical.
        </p>
      ) : null}
      {pair && !equal ? (
        <p className={bannerOkClass} role="status">
          {diffCount} {diffCount === 1 ? 'difference' : 'differences'}
          {truncated ? ' · showing the first 500' : ''}
        </p>
      ) : null}

      <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted">Left JSON</span>
          <textarea
            className={textareaClass}
            value={left}
            onChange={(event) => setLeft(event.target.value)}
            spellCheck={false}
            placeholder='{"hello":"world"}'
            aria-label="Left JSON"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted">Right JSON</span>
          <textarea
            className={textareaClass}
            value={right}
            onChange={(event) => setRight(event.target.value)}
            spellCheck={false}
            placeholder='{"hello":"there"}'
            aria-label="Right JSON"
          />
        </label>
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <span className="text-[13px] text-muted">Difference</span>
        <div
          className="min-h-48 overflow-auto rounded-xl border border-line bg-panel p-3.5 font-mono text-[13.5px] leading-relaxed whitespace-pre text-ink sm:min-h-60"
          aria-readonly="true"
          aria-label="JSON differences"
        >
          {pair ? <JsonDiffView left={pair.left} right={pair.right} /> : <span className="text-muted">Differences appear here</span>}
        </div>
      </div>
    </div>
  )
}
