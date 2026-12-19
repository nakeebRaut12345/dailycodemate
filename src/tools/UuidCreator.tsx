import { useState } from 'react'
import { copyText } from '../lib/copyText'
import { createUuid, formatUuid, type UuidVersion } from '../lib/uuid'
import { actionsClass, bannerErrorClass, buttonClass, checkClass, fieldClass, inputClass, narrowFieldClass, primaryButtonClass, toolbarClass } from '../ui'

const MAX_COUNT = 50

export function UuidCreator() {
  const [version, setVersion] = useState<UuidVersion>('v4')
  const [count, setCount] = useState(5)
  const [uppercase, setUppercase] = useState(false)
  const [hyphens, setHyphens] = useState(true)
  const [values, setValues] = useState<string[]>([])
  const formatted = values.map((value) => formatUuid(value, uppercase, hyphens))
  const overLimit = Number.isFinite(count) && count > MAX_COUNT

  function generate() {
    if (overLimit) return
    const total = Number.isFinite(count)
      ? Math.min(MAX_COUNT, Math.max(1, Math.floor(count)))
      : 1
    setValues(Array.from({ length: total }, () => createUuid(version)))
  }

  async function copy(text: string) {
    await copyText(text)
  }

  return (
    <div>
      <div className={toolbarClass}>
        <label className={fieldClass}>
          Version
          <select
            className={inputClass}
            value={version}
            onChange={(event) => setVersion(event.target.value as UuidVersion)}
          >
            <option value="v4">UUID v4 · random</option>
            <option value="v7">UUID v7 · time-ordered</option>
          </select>
        </label>
        <label className={narrowFieldClass}>
          Count
          <input
            className={inputClass}
            type="number"
            min={1}
            max={MAX_COUNT}
            value={count}
            onChange={(event) => setCount(Number(event.target.value))}
          />
        </label>
        <label className={checkClass}>
          <input
            type="checkbox"
            checked={uppercase}
            onChange={(event) => setUppercase(event.target.checked)}
          />
          Uppercase
        </label>
        <label className={checkClass}>
          <input
            type="checkbox"
            checked={hyphens}
            onChange={(event) => setHyphens(event.target.checked)}
          />
          Hyphens
        </label>
        <div className={actionsClass}>
          <button type="button" className={primaryButtonClass} onClick={generate} disabled={overLimit}>
            Generate
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={() => copy(formatted.join('\n'))}
            disabled={formatted.length === 0}
          >
            Copy all
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={() => {
              setValues([])
            }}
            disabled={formatted.length === 0}
          >
            Clear
          </button>
        </div>
      </div>

      <p className="mb-4 text-sm text-muted">
        Values are created in this browser with the Web Crypto API. Nothing is sent to a server.
        {version === 'v7' ? ' UUID v7 starts with the current Unix time in milliseconds.' : ''}
      </p>
      {overLimit ? (
        <p className={bannerErrorClass} role="alert">
          Count cannot be more than {MAX_COUNT}. Lower the number to generate UUIDs.
        </p>
      ) : null}
      {formatted.length === 0 ? (
        <p className="text-sm text-muted">Generate one or more UUIDs. Up to {MAX_COUNT} at a time.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {formatted.map((value, index) => (
            <li
              key={`${value}-${index}`}
              className="flex flex-col gap-2 rounded-[10px] border border-line bg-panel px-3 py-2.5 sm:flex-row sm:items-center"
            >
              <code className="min-w-0 flex-1 font-mono text-sm wrap-anywhere text-ink">{value}</code>
              <button type="button" className={buttonClass} onClick={() => copy(value)}>
                Copy
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
