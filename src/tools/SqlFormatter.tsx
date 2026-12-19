import { useMemo, useState } from 'react'
import { copyText } from '../lib/copyText'
import { formatSql, sqlDialects, type SqlDialect } from '../lib/sql'
import { actionsClass, bannerErrorClass, bannerOkClass, buttonClass, checkClass, fieldClass, inputClass, primaryButtonClass, toolbarClass } from '../ui'

const SAMPLE = `select u.id, u.name, count(o.id) as orders
from users u
left join orders o on o.user_id = u.id
where u.active = true
group by u.id, u.name
order by orders desc;`

const textareaClass =
  'min-h-48 w-full max-w-full resize-y rounded-xl border border-line bg-code p-3.5 font-mono text-[13.5px] leading-relaxed wrap-anywhere text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-60 md:min-h-[420px]'

export function SqlFormatter() {
  const [input, setInput] = useState('')
  const [dialect, setDialect] = useState<SqlDialect>('sql')
  const [indent, setIndent] = useState<2 | 4>(2)
  const [uppercase, setUppercase] = useState(true)
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')

  const inputBytes = useMemo(() => new TextEncoder().encode(input).length, [input])
  const outputBytes = useMemo(() => new TextEncoder().encode(output).length, [output])

  function run() {
    const result = formatSql(input, dialect, indent, uppercase)
    if (!result.ok) {
      setError(result.error)
      setOutput('')
      return
    }
    setError('')
    setOutput(result.text)
  }

  async function copyOutput() {
    if (!output) return
    await copyText(output)
  }

  function clear() {
    setInput('')
    setOutput('')
    setError('')
  }

  return (
    <div>
      <div className={toolbarClass}>
        <label className={fieldClass}>
          Dialect
          <select
            className={inputClass}
            value={dialect}
            onChange={(event) => setDialect(event.target.value as SqlDialect)}
          >
            {sqlDialects.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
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
          <input type="checkbox" checked={uppercase} onChange={(event) => setUppercase(event.target.checked)} />
          Uppercase keywords
        </label>
        <div className={actionsClass}>
          <button type="button" className={primaryButtonClass} onClick={run}>
            Format
          </button>
          <button type="button" className={buttonClass} onClick={() => copyOutput()} disabled={!output}>
            Copy
          </button>
          <button type="button" className={buttonClass} onClick={clear} disabled={!input && !output && !error}>
            Clear
          </button>
          <button type="button" className={buttonClass} onClick={() => setInput(SAMPLE)}>
            Sample
          </button>
        </div>
      </div>

      <p className="mb-4 text-sm text-muted">SQL is formatted in this browser. Nothing is sent to a server.</p>

      {error ? (
        <p className={bannerErrorClass} role="alert">
          {error}
        </p>
      ) : null}
      {output ? (
        <p className={bannerOkClass} role="status">
          Formatted · {outputBytes} bytes
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted">Input · {inputBytes} bytes</span>
          <textarea
            className={textareaClass}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            placeholder="select * from users"
            aria-label="SQL input"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted">Output</span>
          <textarea
            className={textareaClass}
            value={output}
            readOnly
            spellCheck={false}
            placeholder="Formatted SQL appears here"
            aria-label="SQL output"
          />
        </label>
      </div>
    </div>
  )
}
