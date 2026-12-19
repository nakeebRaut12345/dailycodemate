import { useMemo, useState } from 'react'
import { copyText } from '../lib/copyText'
import {
  formatText,
  textCases,
  textJoins,
  textSorts,
  textStats,
  type TextCase,
  type TextJoin,
  type TextSort,
} from '../lib/textFormat'
import {
  actionsClass,
  bannerOkClass,
  buttonClass,
  checkClass,
  fieldClass,
  inputClass,
  toolbarClass,
} from '../ui'

const SAMPLE = `  user id
User ID
user_id
user id`

const textareaClass =
  'min-h-48 w-full max-w-full resize-y rounded-xl border border-line bg-code p-3.5 font-mono text-[13.5px] leading-relaxed wrap-anywhere text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-60 md:min-h-[420px]'

export function TextFormatter() {
  const [input, setInput] = useState('')
  const [textCase, setTextCase] = useState<TextCase>('keep')
  const [join, setJoin] = useState<TextJoin>('lines')
  const [sort, setSort] = useState<TextSort>('keep')
  const [trimLines, setTrimLines] = useState(true)
  const [collapseSpaces, setCollapseSpaces] = useState(false)
  const [removeEmpty, setRemoveEmpty] = useState(false)
  const [unique, setUnique] = useState(false)

  const output = useMemo(
    () =>
      formatText(input, {
        textCase,
        join,
        sort,
        trimLines,
        collapseSpaces,
        removeEmpty,
        unique,
      }),
    [input, textCase, join, sort, trimLines, collapseSpaces, removeEmpty, unique],
  )
  const inputStats = useMemo(() => textStats(input), [input])
  const outputStats = useMemo(() => textStats(output), [output])

  async function copyOutput() {
    if (!output) return
    await copyText(output)
  }

  function clear() {
    setInput('')
  }

  return (
    <div>
      <div className={toolbarClass}>
        <label className={fieldClass}>
          Case
          <select
            className={inputClass}
            value={textCase}
            onChange={(event) => setTextCase(event.target.value as TextCase)}
          >
            {textCases.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className={fieldClass}>
          Output
          <select
            className={inputClass}
            value={join}
            onChange={(event) => setJoin(event.target.value as TextJoin)}
          >
            {textJoins.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className={fieldClass}>
          Order
          <select
            className={inputClass}
            value={sort}
            onChange={(event) => setSort(event.target.value as TextSort)}
          >
            {textSorts.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className={checkClass}>
          <input type="checkbox" checked={trimLines} onChange={(event) => setTrimLines(event.target.checked)} />
          Trim lines
        </label>
        <label className={checkClass}>
          <input
            type="checkbox"
            checked={collapseSpaces}
            onChange={(event) => setCollapseSpaces(event.target.checked)}
          />
          Collapse spaces
        </label>
        <label className={checkClass}>
          <input
            type="checkbox"
            checked={removeEmpty}
            onChange={(event) => setRemoveEmpty(event.target.checked)}
          />
          Remove empty lines
        </label>
        <label className={checkClass}>
          <input type="checkbox" checked={unique} onChange={(event) => setUnique(event.target.checked)} />
          Unique lines
        </label>
        <div className={actionsClass}>
          <button type="button" className={buttonClass} onClick={() => copyOutput()} disabled={!output}>
            Copy
          </button>
          <button type="button" className={buttonClass} onClick={clear} disabled={!input}>
            Clear
          </button>
          <button type="button" className={buttonClass} onClick={() => setInput(SAMPLE)}>
            Sample
          </button>
        </div>
      </div>

      <p className="mb-4 text-sm text-muted">
        Text is formatted in this browser. Nothing is sent to a server.
      </p>

      {output ? (
        <p className={bannerOkClass} role="status">
          {outputStats.lines} {outputStats.lines === 1 ? 'line' : 'lines'} · {outputStats.words}{' '}
          {outputStats.words === 1 ? 'word' : 'words'} · {outputStats.characters}{' '}
          {outputStats.characters === 1 ? 'character' : 'characters'}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted">
            Input · {inputStats.lines} {inputStats.lines === 1 ? 'line' : 'lines'} · {inputStats.characters}{' '}
            {inputStats.characters === 1 ? 'character' : 'characters'}
          </span>
          <textarea
            className={textareaClass}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            placeholder="Paste text to format"
            aria-label="Text input"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted">Output</span>
          <textarea
            className={textareaClass}
            value={output}
            readOnly
            spellCheck={false}
            placeholder="Formatted text appears here"
            aria-label="Formatted text output"
          />
        </label>
      </div>
    </div>
  )
}
