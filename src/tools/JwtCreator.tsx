import { useState } from 'react'
import { copyText } from '../lib/copyText'
import { createJwt, hmacAlgorithms, type HmacAlgorithm } from '../lib/jwt'
import { actionsClass, bannerErrorClass, buttonClass, checkClass, fieldClass, inputClass, primaryButtonClass, toolbarClass } from '../ui'

const textareaClass =
  'min-h-40 w-full max-w-full resize-y rounded-xl border border-line bg-code p-3.5 font-mono text-[13.5px] leading-relaxed wrap-anywhere text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

function samplePayload(): string {
  return JSON.stringify(
    {
      sub: '1234567890',
      name: 'Ada Lovelace',
      iat: Math.floor(Date.now() / 1000),
    },
    null,
    2,
  )
}

export function JwtCreator({ onDecode }: { onDecode: (token: string) => void }) {
  const [algorithm, setAlgorithm] = useState<HmacAlgorithm>('HS256')
  const [secret, setSecret] = useState('')
  const [showSecret, setShowSecret] = useState(false)
  const [header, setHeader] = useState('{\n  "alg": "HS256",\n  "typ": "JWT"\n}')
  const [payload, setPayload] = useState(samplePayload)
  const [token, setToken] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  function chooseAlgorithm(next: HmacAlgorithm) {
    setAlgorithm(next)
    setHeader((current) => {
      try {
        const parsed = JSON.parse(current) as unknown
        if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return JSON.stringify({ ...parsed, alg: next }, null, 2)
        }
      } catch {
        return current
      }
      return current
    })
  }

  async function create() {
    setPending(true)
    const result = await createJwt(header, payload, secret, algorithm)
    setPending(false)
    if (!result.ok) {
      setError(result.error)
      setToken('')
      return
    }
    setError('')
    setHeader(result.headerText)
    setToken(result.token)
  }

  return (
    <div>
      <div className={toolbarClass}>
        <label className={fieldClass}>
          Algorithm
          <select
            className={inputClass}
            value={algorithm}
            onChange={(event) => chooseAlgorithm(event.target.value as HmacAlgorithm)}
          >
            {hmacAlgorithms.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className={fieldClass}>
          HMAC secret
          <input
            className={inputClass}
            type={showSecret ? 'text' : 'password'}
            value={secret}
            autoComplete="off"
            onChange={(event) => setSecret(event.target.value)}
          />
        </label>
        <label className={checkClass}>
          <input
            type="checkbox"
            checked={showSecret}
            onChange={(event) => setShowSecret(event.target.checked)}
          />
          Show secret
        </label>
        <div className={actionsClass}>
          <button type="button" className={primaryButtonClass} onClick={() => void create()} disabled={pending}>
            {pending ? 'Creating' : 'Create'}
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={() => {
              if (token) void copyText(token)
            }}
            disabled={!token}
          >
            Copy
          </button>
          <button type="button" className={buttonClass} onClick={() => onDecode(token)} disabled={!token}>
            Decode
          </button>
        </div>
      </div>

      <p className="mb-4 text-sm text-muted">
        The token is signed here with HMAC. The secret is not sent anywhere. Unsigned tokens are not created.
      </p>
      {error ? (
        <p className={bannerErrorClass} role="alert">
          {error}
        </p>
      ) : null}

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted">Header</span>
          <textarea
            className={textareaClass}
            value={header}
            onChange={(event) => setHeader(event.target.value)}
            spellCheck={false}
            aria-label="JWT header JSON"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted">Payload</span>
          <textarea
            className={textareaClass}
            value={payload}
            onChange={(event) => setPayload(event.target.value)}
            spellCheck={false}
            aria-label="JWT payload JSON"
          />
        </label>
      </div>

      <label className="flex flex-col gap-2">
        <span className="text-[13px] text-muted">Token</span>
        <textarea
          className={textareaClass}
          value={token}
          readOnly
          spellCheck={false}
          placeholder="The signed token appears here"
          aria-label="Created JSON Web Token"
        />
      </label>
    </div>
  )
}
