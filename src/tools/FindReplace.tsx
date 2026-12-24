import { useMemo, useState } from 'react'
import { copyText } from '../lib/copyText'
import { findAndReplace } from '../lib/findReplace'
import {
  actionsClass,
  bannerErrorClass,
  bannerOkClass,
  buttonClass,
  checkClass,
  fieldClass,
  inputClass,
  primaryButtonClass,
  toolbarClass,
} from '../ui'

const SAMPLE = `The daily list
Daily notes
A daily reminder`

const textareaClass =
  'min-h-48 w-full max-w-full resize-y rounded-xl border border-line bg-code p-3.5 font-mono text-[13.5px] leading-relaxed wrap-anywhere text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-60 md:min-h-[320px]'

export function FindReplace() {
  const [input, setInput] = useState('')
  const [find, setFind] = useState('')
  const [replace, setReplace] = useState('')
  const [matchCase, setMatchCase] = useState(false)
  const [wholeWord, setWholeWord] = useState(true)
  const [useRegex, setUseRegex] = useState(false)
  const [output, setOutput] = useState('')
  const [replaced, setReplaced] = useState(false)

  const options = useMemo(
    () => ({ matchCase, wholeWord, useRegex }),
    [matchCase, wholeWord, useRegex],
  )
  const preview = useMemo(
    () => findAndReplace(input, find, replace, options, false),
    [input, find, replace, options],
  )

  function replaceAll() {
    const result = findAndReplace(input, find, replace, options, true)
    if (!result.ok) return
    setOutput(result.output)
    setReplaced(true)
  }

  async function copyOutput() {
    const value = replaced ? output : input
    if (!value) return
    await copyText(value)
  }

  function clear() {
    setInput('')
    setFind('')
    setReplace('')
    setOutput('')
    setReplaced(false)
  }

  const matchLabel = !preview.ok
    ? preview.error
    : !find
      ? 'Enter text to find.'
      : `${preview.count} ${preview.count === 1 ? 'match' : 'matches'}`

  return (
    <div>
      <div className={toolbarClass}>
        <label className={fieldClass}>
          Find
          <input
            className={inputClass}
            value={find}
            onChange={(event) => {
              setFind(event.target.value)
              setReplaced(false)
            }}
            spellCheck={false}
            placeholder="Text to find"
            aria-label="Find"
          />
        </label>
        <label className={fieldClass}>
          Replace with
          <input
            className={inputClass}
            value={replace}
            onChange={(event) => {
              setReplace(event.target.value)
              setReplaced(false)
            }}
            spellCheck={false}
            placeholder="Replacement text"
            aria-label="Replace with"
          />
        </label>
        <label className={checkClass}>
          <input
            type="checkbox"
            checked={matchCase}
            onChange={(event) => {
              setMatchCase(event.target.checked)
              setReplaced(false)
            }}
          />
          Match case
        </label>
        <label className={checkClass}>
          <input
            type="checkbox"
            checked={wholeWord}
            onChange={(event) => {
              setWholeWord(event.target.checked)
              setReplaced(false)
            }}
          />
          Whole word
        </label>
        <label className={checkClass}>
          <input
            type="checkbox"
            checked={useRegex}
            onChange={(event) => {
              setUseRegex(event.target.checked)
              setReplaced(false)
            }}
          />
          Regular expression
        </label>
        <div className={actionsClass}>
          <button
            type="button"
            className={primaryButtonClass}
            onClick={replaceAll}
            disabled={!input || !find || !preview.ok || preview.count === 0}
          >
            Replace all
          </button>
          <button type="button" className={buttonClass} onClick={() => copyOutput()} disabled={!input && !output}>
            Copy
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={clear}
            disabled={!input && !find && !replace && !output}
          >
            Clear
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={() => {
              setInput(SAMPLE)
              setFind('daily')
              setReplace('today')
              setOutput('')
              setReplaced(false)
            }}
          >
            Sample
          </button>
        </div>
      </div>

      <p className="mb-4 text-sm text-muted">Find and replace runs in this browser. Nothing is sent to a server.</p>

      {!preview.ok ? (
        <p className={bannerErrorClass} role="alert">
          {preview.error}
        </p>
      ) : (
        <p className={bannerOkClass} role="status">
          {matchLabel}
          {replaced ? ' · Replaced in the output.' : ''}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted">Input</span>
          <textarea
            className={textareaClass}
            value={input}
            onChange={(event) => {
              setInput(event.target.value)
              setReplaced(false)
            }}
            spellCheck={false}
            placeholder="Paste text to search"
            aria-label="Find and replace input"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted">Output</span>
          <textarea
            className={textareaClass}
            value={replaced ? output : ''}
            readOnly
            spellCheck={false}
            placeholder="Replaced text appears here"
            aria-label="Find and replace output"
          />
        </label>
      </div>
    </div>
  )
}
