export type JwtDecodeResult =
  | {
      ok: true
      header: unknown
      payload: unknown
      headerText: string
      payloadText: string
      signature: string
    }
  | {
      ok: false
      error: string
    }

const TIME_CLAIMS = new Set(['exp', 'nbf', 'iat', 'auth_time'])

export const hmacAlgorithms = ['HS256', 'HS384', 'HS512'] as const
export type HmacAlgorithm = (typeof hmacAlgorithms)[number]

const hmacHash: Record<HmacAlgorithm, 'SHA-256' | 'SHA-384' | 'SHA-512'> = {
  HS256: 'SHA-256',
  HS384: 'SHA-384',
  HS512: 'SHA-512',
}

export type JwtCreateResult =
  | { ok: true; token: string; headerText: string }
  | { ok: false; error: string }

export async function createJwt(
  headerJson: string,
  payloadJson: string,
  secret: string,
  algorithm: HmacAlgorithm,
): Promise<JwtCreateResult> {
  if (!secret) {
    return { ok: false, error: 'Enter an HMAC secret. It is used only in this browser.' }
  }

  let header: Record<string, unknown>
  let payload: unknown
  try {
    header = parseObject(headerJson, 'Header')
    payload = parseObject(payloadJson, 'Payload')
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Header or payload is not valid JSON.' }
  }

  if (typeof header.alg === 'string' && header.alg.toLowerCase() === 'none') {
    return { ok: false, error: 'Unsigned tokens are not created. Choose HS256, HS384, or HS512.' }
  }

  const signedHeader = {
    ...header,
    alg: algorithm,
    typ: typeof header.typ === 'string' ? header.typ : 'JWT',
  }
  const signingInput = `${encodeJson(signedHeader)}.${encodeJson(payload)}`

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: hmacHash[algorithm] },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signingInput))
  return {
    ok: true,
    token: `${signingInput}.${bytesToBase64Url(new Uint8Array(signature))}`,
    headerText: JSON.stringify(signedHeader, null, 2),
  }
}

function parseObject(source: string, label: string): Record<string, unknown> {
  let value: unknown
  try {
    value = JSON.parse(source)
  } catch (error) {
    const message = error instanceof SyntaxError ? error.message : 'Invalid JSON'
    throw new Error(`${label}: ${message}`)
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} must be a JSON object.`)
  }
  return value as Record<string, unknown>
}

function encodeJson(value: unknown): string {
  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(value)))
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/g, '')
}

export function decodeJwt(token: string): JwtDecodeResult {
  const source = token.trim().replace(/^Bearer\s+/i, '')
  if (!source) {
    return { ok: false, error: 'Paste a JSON Web Token to decode it.' }
  }

  const parts = source.split('.')
  if (parts.length === 5) {
    return { ok: false, error: 'This looks like an encrypted token (JWE). This tool decodes signed tokens (JWS) only.' }
  }
  if (parts.length !== 3 || parts.some((part) => part.length === 0)) {
    return { ok: false, error: 'A signed token has three dot-separated parts: header, payload, and signature.' }
  }

  const [headerPart, payloadPart, signature] = parts
  let header: unknown
  let payload: unknown
  try {
    header = JSON.parse(decodeBase64Url(headerPart))
    payload = JSON.parse(decodeBase64Url(payloadPart))
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not decode this token.'
    return { ok: false, error: message }
  }

  if (header === null || typeof header !== 'object' || Array.isArray(header)) {
    return { ok: false, error: 'The token header is not a JSON object.' }
  }
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, error: 'The token payload is not a JSON object.' }
  }

  return {
    ok: true,
    header,
    payload,
    headerText: JSON.stringify(header, null, 2),
    payloadText: JSON.stringify(payload, null, 2),
    signature,
  }
}

export function claimTime(key: string, value: unknown): string | null {
  if (!TIME_CLAIMS.has(key) || typeof value !== 'number' || !Number.isFinite(value)) return null
  const date = new Date(value * 1000)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleString()
}

export function claimTiming(payload: unknown, now = Date.now()): string[] {
  if (payload === null || typeof payload !== 'object') return []
  const record = payload as Record<string, unknown>
  const notes: string[] = []
  const exp = numericDate(record.exp)
  const nbf = numericDate(record.nbf)
  if (nbf !== null && now < nbf) notes.push('nbf is still in the future.')
  if (exp !== null && now >= exp) notes.push('exp is in the past.')
  if (exp !== null && now < exp && (nbf === null || now >= nbf)) {
    notes.push('The exp and nbf claims include the current time.')
  }
  return notes
}

function numericDate(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return value * 1000
}

function decodeBase64Url(segment: string): string {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=')
  let binary: string
  try {
    binary = atob(padded)
  } catch {
    throw new Error('A token part is not valid base64url.')
  }
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}
