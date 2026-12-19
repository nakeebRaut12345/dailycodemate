import { useMemo, useState } from 'react'
import { analyzePassword } from '../lib/password'
import { buttonClass, checkClass } from '../ui'

const meterClass = ['bg-danger', 'bg-danger', 'bg-accent', 'bg-ok', 'bg-ok'] as const

export function PasswordAnalyzer() {
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const analysis = useMemo(() => analyzePassword(password), [password])

  return (
    <div>
      <button
        type="button"
        className={`${buttonClass} absolute top-4 right-4 sm:top-5 sm:right-6 md:top-7 md:right-8`}
        onClick={() => {
          setPassword('')
          setVisible(false)
        }}
        disabled={!password}
      >
        Clear
      </button>

      <p className="mb-4 max-w-xl pr-24 text-sm text-muted">
        The password is checked in this browser and is not sent anywhere.
      </p>

      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-start">
        <label className="flex w-full max-w-sm flex-col gap-2">
          <span className="text-[13px] leading-5 text-muted">Password</span>
          <input
            className="h-11 w-full min-w-0 rounded-xl border border-line bg-code px-3.5 font-mono text-sm text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-10"
            type={visible ? 'text' : 'password'}
            value={password}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setPassword(event.target.value)}
            aria-label="Password to analyze"
          />
        </label>
        <div className="flex w-full flex-col gap-2 sm:w-72">
          <span className="text-[13px] leading-5 text-muted">Time to guess</span>
          <div className="flex min-h-11 items-center rounded-xl border border-line bg-panel px-3.5 sm:min-h-10">
            <p className="text-sm leading-5 text-ink">{analysis ? analysis.crackTime : '—'}</p>
          </div>
        </div>
      </div>

      <label className={`${checkClass} mb-4`}>
        <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} />
        Show password
      </label>

      {analysis ? (
        <div className="flex flex-col gap-4">
          <section>
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-medium text-ink">{analysis.label}</h2>
              <p className="text-sm text-muted">{analysis.entropy} bits</p>
            </div>
            <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
              {meterClass.map((color, index) => (
                <span
                  key={color + index}
                  className={`h-2 rounded-full ${index <= analysis.score ? color : 'bg-line'}`}
                />
              ))}
            </div>
          </section>

          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {analysis.checks.map((check) => (
              <li
                key={check.label}
                className="rounded-[10px] border border-line bg-panel px-3 py-2.5 text-sm text-ink"
              >
                <span className={check.ok ? 'text-ok' : 'text-danger'}>{check.ok ? 'Met' : 'Missing'}</span>
                <span className="ml-2">{check.label}</span>
              </li>
            ))}
          </ul>

          <ul className="flex flex-col gap-2">
            {analysis.suggestions.map((suggestion) => (
              <li key={suggestion} className="text-sm text-muted">
                {suggestion}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-muted">Enter a password to see its strength.</p>
      )}
    </div>
  )
}
