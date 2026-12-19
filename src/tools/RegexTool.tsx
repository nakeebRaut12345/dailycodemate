import { useMemo, useState, type ReactNode } from 'react'
import {
  explainRegex,
  formatRegexLiteral,
  normalizeFlags,
  readRegexSource,
  testRegex,
  type RegexPiece,
} from '../lib/regex'
import { actionsClass, bannerErrorClass, bannerOkClass, buttonClass, checkClass } from '../ui'

const FLAGS = [
  ['g', 'global'],
  ['i', 'ignore case'],
  ['m', 'multiline'],
  ['s', 'dot all'],
  ['u', 'unicode'],
  ['v', 'unicode sets'],
  ['y', 'sticky'],
  ['d', 'indices'],
] as const

const SAMPLE_PATTERN = String.raw`[\w.+-]+@[\w.-]+\.[a-z]{2,}`
const SAMPLE_TEXT = 'Write to ada@example.com or grace@lab.org.'
const SAMPLE_LITERAL = String.raw`/^https?:\/\/\S+$/i`

const textareaClass =
  'min-h-36 w-full max-w-full resize-y rounded-xl border border-line bg-code p-3.5 font-mono text-[13.5px] leading-relaxed wrap-anywhere text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

export function RegexTool() {
  const [mode, setMode] = useState<'create' | 'decode'>('create')
  const [pattern, setPattern] = useState('')
  const [patternField, setPatternField] = useState('')
  const [flags, setFlags] = useState('g')
  const [text, setText] = useState('')
  const [literal, setLiteral] = useState('')

  const tested = useMemo(() => (pattern ? testRegex(pattern, flags, text) : null), [pattern, flags, text])
  const explained = useMemo(() => (literal.trim() ? explainRegex(literal) : null), [literal])

  function toggleFlag(flag: string) {
    const enabled = flags.includes(flag)
    let next = enabled ? flags.replace(flag, '') : flags + flag
    if (!enabled && flag === 'u') next = next.replaceAll('v', '')
    if (!enabled && flag === 'v') next = next.replaceAll('u', '')
    next = normalizeFlags(next)
    setFlags(next)
    if (pattern) setPatternField(formatRegexLiteral(pattern, next))
  }

  function changePattern(value: string) {
    setPatternField(value)
    if (value.startsWith('/')) {
      const parsed = readRegexSource(value)
      if (!parsed) return
      setPattern(parsed.pattern)
      setFlags(normalizeFlags(parsed.flags))
      return
    }
    setPattern(value)
  }

  return (
    <div>
      <div className="mb-4 flex w-full rounded-lg border border-line bg-panel p-1 sm:inline-flex sm:w-auto" role="tablist" aria-label="Regex mode">
        {(
          [
            ['create', 'Create'],
            ['decode', 'Decode'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            className={`h-11 flex-1 cursor-pointer rounded-md px-3 text-sm sm:h-8 sm:flex-none ${mode === id ? 'bg-accent text-accent-fg' : 'text-ink'}`}
            onClick={() => setMode(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'create' ? (
        <div>
          <div className={`${actionsClass} mb-4`}>
            <button
              type="button"
              className={buttonClass}
              onClick={() => {
                setPattern(SAMPLE_PATTERN)
                setPatternField(formatRegexLiteral(SAMPLE_PATTERN, 'gi'))
                setText(SAMPLE_TEXT)
                setFlags('gi')
              }}
            >
              Sample
            </button>
            <button
              type="button"
              className={buttonClass}
              onClick={() => {
                setLiteral(formatRegexLiteral(pattern, flags))
                setMode('decode')
              }}
              disabled={!pattern}
            >
              Decode
            </button>
            <button
              type="button"
              className={buttonClass}
              onClick={() => {
                setPattern('')
                setPatternField('')
                setText('')
              }}
              disabled={!pattern && !text}
            >
              Clear
            </button>
          </div>

          <p className="mb-4 text-sm text-muted">
            The pattern is tested in this browser with JavaScript regular expressions.
          </p>

          <label className="mb-3 flex flex-col gap-2">
            <span className="text-[13px] text-muted">Pattern</span>
            <input
              className="h-11 w-full min-w-0 rounded-xl border border-line bg-code px-3.5 font-mono text-sm text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-10"
              value={patternField}
              onChange={(event) => changePattern(event.target.value)}
              spellCheck={false}
              placeholder="[\w.+-]+@[\w.-]+\.[a-z]{2,}"
              aria-label="Regular expression pattern"
            />
          </label>

          <fieldset className="mb-4 grid grid-cols-2 gap-x-3 sm:grid-cols-4">
            <legend className="sr-only">Flags</legend>
            {FLAGS.map(([flag, label]) => (
              <label key={flag} className={checkClass}>
                <input
                  type="checkbox"
                  checked={flags.includes(flag)}
                  onChange={() => toggleFlag(flag)}
                />
                <span>
                  <code className="font-mono text-ink">{flag}</code> {label}
                </span>
              </label>
            ))}
          </fieldset>

          {tested && !tested.ok ? (
            <p className={bannerErrorClass} role="alert">
              {tested.error}
            </p>
          ) : null}

          <label className="mb-4 flex flex-col gap-2">
            <span className="text-[13px] text-muted">Test text</span>
            <textarea
              className={textareaClass}
              value={text}
              onChange={(event) => setText(event.target.value)}
              spellCheck={false}
              placeholder="Text to test against the pattern"
              aria-label="Text to test"
            />
          </label>

          {tested?.ok && text ? (
            <section className="flex flex-col gap-3">
              <p className={bannerOkClass} role="status">
                {tested.matches.length === 0
                  ? 'No matches.'
                  : `${tested.matches.length} match${tested.matches.length === 1 ? '' : 'es'}${tested.truncated ? ', showing the first 100' : ''}.`}
              </p>
              <Highlighted text={text} ranges={tested.matches.map((match) => ({ start: match.index, end: match.index + match.text.length }))} />
              {tested.matches.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {tested.matches.map((match, index) => (
                    <li key={`${match.index}-${index}`} className="rounded-[10px] border border-line bg-panel px-3 py-2.5">
                      <p className="font-mono text-sm wrap-anywhere text-ink">
                        {match.text || 'empty match'}
                        <span className="ml-2 text-muted">at {match.index}</span>
                      </p>
                      {match.groups.length > 0 ? (
                        <ul className="mt-2 flex flex-col gap-1">
                          {match.groups.map((group) => (
                            <li key={group.name} className="text-sm text-muted">
                              <code className="font-mono text-ink">{group.name}</code> {group.value}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null}
        </div>
      ) : (
        <div>
          <div className={`${actionsClass} mb-4`}>
            <button type="button" className={buttonClass} onClick={() => setLiteral(SAMPLE_LITERAL)}>
              Sample
            </button>
            <button type="button" className={buttonClass} onClick={() => setLiteral('')} disabled={!literal}>
              Clear
            </button>
          </div>
          <p className="mb-4 text-sm text-muted">
            Paste a pattern, or a JavaScript literal such as /pattern/flags.
          </p>
          <label className="mb-4 flex flex-col gap-2">
            <span className="text-[13px] text-muted">Expression</span>
            <textarea
              className={textareaClass}
              value={literal}
              onChange={(event) => setLiteral(event.target.value)}
              spellCheck={false}
              placeholder="/^https?:\/\/\S+$/i"
              aria-label="Regular expression to decode"
            />
          </label>
          {explained && !explained.ok ? (
            <p className={bannerErrorClass} role="alert">
              {explained.error}
            </p>
          ) : null}
          {explained?.ok ? (
            <div className="flex flex-col gap-3">
              <section className="rounded-[10px] border border-line bg-panel px-3 py-2.5">
                <h2 className="text-sm font-medium text-ink">Example</h2>
                {explained.example === null ? (
                  <p className="mt-1 text-sm text-muted">No sample text for this pattern.</p>
                ) : (
                  <>
                    <pre className="mt-1 font-mono text-sm wrap-anywhere whitespace-pre-wrap text-ink">
                      {explained.example.length > 0 ? explained.example : '∅'}
                    </pre>
                    <p className="mt-1 text-sm text-muted">
                      {explained.example.length > 0
                        ? 'One string this pattern matches.'
                        : 'This pattern matches an empty string.'}
                    </p>
                  </>
                )}
              </section>
              {explained.flagNotes.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {explained.flagNotes.map((note) => (
                    <li key={note} className="rounded-[10px] border border-line bg-panel px-3 py-2.5 text-sm text-ink">
                      {note}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">No flags.</p>
              )}
              <PieceList pieces={explained.pieces} />
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

function Highlighted({ text, ranges }: { text: string; ranges: { start: number; end: number }[] }) {
  const nodes: ReactNode[] = []
  let cursor = 0
  ranges.forEach((range, index) => {
    const start = Math.max(range.start, cursor)
    const end = Math.max(range.end, start)
    if (start > cursor) nodes.push(<span key={`text-${index}`}>{text.slice(cursor, start)}</span>)
    const slice = text.slice(start, end)
    nodes.push(
      <mark key={`match-${index}`} className="rounded bg-accent-soft text-ink">
        {slice || '∅'}
      </mark>,
    )
    cursor = end
  })
  if (cursor < text.length) nodes.push(<span key="rest">{text.slice(cursor)}</span>)

  return (
    <pre className="overflow-auto rounded-xl border border-line bg-code p-3.5 font-mono text-[13.5px] leading-relaxed whitespace-pre-wrap text-ink">
      {nodes}
    </pre>
  )
}

function PieceList({ pieces }: { pieces: RegexPiece[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {pieces.map((piece, index) => (
        <li key={`${piece.source}-${index}`} className="rounded-[10px] border border-line bg-panel px-3 py-2.5">
          {piece.source ? (
            <code className="font-mono text-sm wrap-anywhere text-ink">{piece.source}</code>
          ) : null}
          <p className={`${piece.source ? 'mt-1' : ''} text-sm text-muted`}>{piece.meaning}</p>
          {piece.children ? (
            <div className="mt-2 border-l border-line pl-3">
              <PieceList pieces={piece.children} />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
