import { useRef, useState } from 'react'
import { copyText } from '../lib/copyText'
import { compareText, formatTextDiffReport, type TextDiffRow } from '../lib/textDiff'
import { actionsClass, bannerErrorClass, bannerOkClass, buttonClass, primaryButtonClass } from '../ui'

const LEFT_SAMPLE = `The quick brown fox
jumps over the lazy dog.
Pack my box.`

const RIGHT_SAMPLE = `The quick red fox
jumps over the lazy dog.
Pack my box with five dozen liquor jugs.`

const editorClass =
  'flex min-h-48 resize-y overflow-hidden rounded-xl border border-line bg-code focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent sm:min-h-60 md:min-h-[280px]'

export function TextCompare() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [rows, setRows] = useState<TextDiffRow[] | null>(null)
  const [report, setReport] = useState('')
  const [summary, setSummary] = useState('')
  const [error, setError] = useState('')

  function compare() {
    const result = compareText(left, right)
    if (!result.ok) {
      setError(result.error)
      setRows(null)
      setReport('')
      setSummary('')
      return
    }
    setError('')
    setRows(result.rows)
    setReport(formatTextDiffReport(result.rows))
    setSummary(
      result.equal
        ? 'The two texts are identical.'
        : `${result.changed} changed · ${result.added} added · ${result.removed} removed`,
    )
  }

  async function copyReport() {
    if (!report) return
    await copyText(report)
  }

  function clear() {
    setLeft('')
    setRight('')
    setRows(null)
    setReport('')
    setSummary('')
    setError('')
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
        <button type="button" className={buttonClass} onClick={clear} disabled={!left && !right && !rows && !error}>
          Clear
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={() => {
            setLeft(LEFT_SAMPLE)
            setRight(RIGHT_SAMPLE)
            setRows(null)
            setReport('')
            setSummary('')
            setError('')
          }}
        >
          Sample
        </button>
      </div>

      <p className="mb-4 text-sm text-muted">
        Comparison is line by line. Red is text only on the left, green is text only on the right.
      </p>

      {error ? (
        <p className={bannerErrorClass} role="alert">
          {error}
        </p>
      ) : null}
      {summary ? (
        <p className={bannerOkClass} role="status">
          {summary}
        </p>
      ) : null}

      <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted">Left text</span>
          <NumberedTextarea
            value={left}
            onChange={setLeft}
            placeholder="Original text"
            label="Left text"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted">Right text</span>
          <NumberedTextarea
            value={right}
            onChange={setRight}
            placeholder="Changed text"
            label="Right text"
          />
        </label>
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <span className="text-[13px] text-muted">Difference</span>
        <div
          className="min-h-48 overflow-auto rounded-xl border border-line bg-panel"
          aria-readonly="true"
          aria-label="Text differences"
        >
          {rows ? (
            <ol className="font-mono text-[13px] leading-relaxed">
              {rows.map((row, index) => (
                <li
                  key={`${row.kind}-${index}`}
                  className={`grid grid-cols-[3.5rem_1fr] gap-2 border-b border-line px-3 py-1.5 last:border-b-0 ${rowClass(row.kind)}`}
                >
                  <span className="text-muted">{lineLabel(row)}</span>
                  <span className="min-w-0 wrap-anywhere whitespace-pre-wrap text-ink">
                    {row.kind === 'changed' ? <ChangedLine parts={row.parts} /> : row.kind === 'added' ? row.right : row.left}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="p-3.5 text-sm text-muted">Differences appear here.</p>
          )}
        </div>
      </div>
    </div>
  )
}

function NumberedTextarea({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  label: string
}) {
  const gutterRef = useRef<HTMLDivElement>(null)
  const lineCount = Math.max(1, value.split('\n').length)

  return (
    <div className={editorClass}>
      <div
        ref={gutterRef}
        className="w-10 shrink-0 overflow-hidden border-r border-line bg-panel py-3.5 text-right font-mono text-[13.5px] leading-relaxed text-muted"
        aria-hidden="true"
      >
        {Array.from({ length: lineCount }, (_, index) => (
          <div key={index} className="px-2">
            {index + 1}
          </div>
        ))}
      </div>
      <textarea
        className="h-full min-h-48 w-full min-w-0 flex-1 resize-none overflow-auto bg-transparent py-3.5 pr-3.5 pl-3 font-mono text-[13.5px] leading-relaxed whitespace-pre text-ink outline-none sm:min-h-60 md:min-h-[280px]"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onScroll={(event) => {
          if (gutterRef.current) gutterRef.current.scrollTop = event.currentTarget.scrollTop
        }}
        spellCheck={false}
        placeholder={placeholder}
        aria-label={label}
      />
    </div>
  )
}

function ChangedLine({ parts }: { parts: TextDiffRow['parts'] }) {
  return (
    <>
      {parts.map((part, index) => (
        <span
          key={`${part.kind}-${index}`}
          className={
            part.kind === 'removed'
              ? 'rounded bg-danger-soft px-0.5 text-danger'
              : part.kind === 'added'
                ? 'rounded bg-ok-soft px-0.5 text-ok'
                : undefined
          }
        >
          {part.text}
        </span>
      ))}
    </>
  )
}

function lineLabel(row: TextDiffRow): string {
  if (row.leftNumber && row.rightNumber) {
    return row.leftNumber === row.rightNumber ? String(row.leftNumber) : `${row.leftNumber}/${row.rightNumber}`
  }
  return String(row.leftNumber ?? row.rightNumber ?? '')
}

function rowClass(kind: TextDiffRow['kind']): string {
  if (kind === 'added') return 'bg-ok-soft'
  if (kind === 'removed') return 'bg-danger-soft'
  if (kind === 'changed') return 'bg-accent-soft'
  return ''
}
