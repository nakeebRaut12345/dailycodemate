import { useMemo, useState } from 'react'
import { copyText } from '../lib/copyText'
import { claimTime, claimTiming, decodeJwt } from '../lib/jwt'
import { JwtCreator } from './JwtCreator'
import { actionsClass, bannerErrorClass, bannerOkClass, buttonClass } from '../ui'

const SAMPLE =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'

const textareaClass =
  'min-h-40 w-full max-w-full resize-y rounded-xl border border-line bg-code p-3.5 font-mono text-[13.5px] leading-relaxed wrap-anywhere text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

export function JwtDecoder() {
  const [mode, setMode] = useState<'decode' | 'create'>('decode')
  const [token, setToken] = useState('')
  const decoded = useMemo(() => (token.trim() ? decodeJwt(token) : null), [token])
  const timing = decoded?.ok ? claimTiming(decoded.payload) : []

  async function copy(text: string) {
    await copyText(text)
  }

  return (
    <div>
      <div className="mb-4 flex w-full rounded-lg border border-line bg-panel p-1 sm:inline-flex sm:w-auto" role="tablist" aria-label="JWT mode">
        {(
          [
            ['decode', 'Decode'],
            ['create', 'Create'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            className={`h-11 flex-1 cursor-pointer rounded-md px-3 text-sm sm:h-8 sm:flex-none ${
              mode === id ? 'bg-accent text-accent-fg' : 'text-ink'
            }`}
            onClick={() => setMode(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'create' ? (
        <JwtCreator
          onDecode={(next) => {
            setToken(next)
            setMode('decode')
          }}
        />
      ) : (
        <DecodeView
          token={token}
          decoded={decoded}
          timing={timing}
          onToken={setToken}
          onCopy={copy}
          onClear={() => setToken('')}
        />
      )}
    </div>
  )
}

function DecodeView({
  token,
  decoded,
  timing,
  onToken,
  onCopy,
  onClear,
}: {
  token: string
  decoded: ReturnType<typeof decodeJwt> | null
  timing: string[]
  onToken: (token: string) => void
  onCopy: (text: string) => void
  onClear: () => void
}) {
  return (
    <div>
      <div className={`${actionsClass} mb-4`}>
        <button type="button" className={buttonClass} onClick={() => onToken(SAMPLE)}>
          Sample
        </button>
        <button type="button" className={buttonClass} onClick={onClear} disabled={!token}>
          Clear
        </button>
      </div>

      <p className="mb-4 text-sm text-muted">
        Decoding stays in this browser. The signature is shown as-is and is not checked.
      </p>

      <label className="mb-4 flex flex-col gap-2">
        <span className="text-[13px] text-muted">Token</span>
        <textarea
          className={textareaClass}
          value={token}
          onChange={(event) => onToken(event.target.value)}
          spellCheck={false}
          placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
          aria-label="JSON Web Token"
        />
      </label>

      {decoded && !decoded.ok ? (
        <p className={bannerErrorClass} role="alert">
          {decoded.error}
        </p>
      ) : null}

      {decoded?.ok ? (
        <div className="flex flex-col gap-4">
          {timing.length > 0 ? (
            <p className={bannerOkClass} role="status">
              {timing.join(' ')} These times come from the claims only.
            </p>
          ) : null}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <JsonPart title="Header" text={decoded.headerText} onCopy={() => onCopy(decoded.headerText)} />
            <JsonPart title="Payload" text={decoded.payloadText} onCopy={() => onCopy(decoded.payloadText)} />
          </section>
          <Claims payload={decoded.payload} />
          <section>
            <h2 className="mb-2 text-sm font-medium text-ink">Signature</h2>
            <p className="rounded-xl border border-line bg-panel px-3.5 py-3 font-mono text-[13px] wrap-anywhere text-ink">
              {decoded.signature}
            </p>
          </section>
        </div>
      ) : null}
    </div>
  )
}

function JsonPart({
  title,
  text,
  onCopy,
}: {
  title: string
  text: string
  onCopy: () => void
}) {
  return (
    <section className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-ink">{title}</h2>
        <button type="button" className={buttonClass} onClick={onCopy}>
          Copy
        </button>
      </div>
      <textarea className={`${textareaClass} min-h-52`} value={text} readOnly spellCheck={false} aria-label={title} />
    </section>
  )
}

function Claims({ payload }: { payload: unknown }) {
  if (payload === null || typeof payload !== 'object') return null
  const entries = Object.entries(payload as Record<string, unknown>).flatMap(([key, value]) => {
    const when = claimTime(key, value)
    return when ? [[key, when] as const] : []
  })
  if (entries.length === 0) return null

  return (
    <section>
      <h2 className="mb-2 text-sm font-medium text-ink">Claim times</h2>
      <ul className="flex flex-col gap-2">
        {entries.map(([key, when]) => (
          <li
            key={key}
            className="flex flex-wrap items-baseline justify-between gap-2 rounded-[10px] border border-line bg-panel px-3 py-2.5"
          >
            <code className="font-mono text-sm text-ink">{key}</code>
            <span className="text-sm text-muted">{when}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
