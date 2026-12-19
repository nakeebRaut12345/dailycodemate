export type PasswordCheck = {
  label: string
  ok: boolean
}

export type PasswordAnalysis = {
  score: 0 | 1 | 2 | 3 | 4
  label: string
  entropy: number
  crackTime: string
  checks: PasswordCheck[]
  suggestions: string[]
}

const COMMON = new Set([
  'password',
  'password1',
  '123456',
  '12345678',
  '123456789',
  'qwerty',
  'abc123',
  'letmein',
  'admin',
  'welcome',
  'monkey',
  'dragon',
  'iloveyou',
  '111111',
  'sunshine',
  'princess',
  'football',
  'charlie',
  'aa123456',
])

const LABELS = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'] as const

export function analyzePassword(password: string): PasswordAnalysis | null {
  if (!password) return null

  const lower = /[a-z]/.test(password)
  const upper = /[A-Z]/.test(password)
  const digit = /\d/.test(password)
  const symbol = /[^A-Za-z0-9]/.test(password)
  const classes = [lower, upper, digit, symbol].filter(Boolean).length
  const common = COMMON.has(password.toLowerCase())
  const repeated = /(.)\1{2,}/.test(password)
  const sequential = hasSequence(password)

  let pool = 0
  if (lower) pool += 26
  if (upper) pool += 26
  if (digit) pool += 10
  if (symbol) pool += 32
  if (pool === 0) pool = 1

  let entropy = password.length * Math.log2(pool)
  if (repeated) entropy *= 0.75
  if (sequential) entropy *= 0.8
  if (common) entropy = Math.min(entropy, 10)
  entropy = Math.round(entropy)

  let score: PasswordAnalysis['score'] = 0
  if (entropy >= 80 && password.length >= 14 && classes >= 3 && !common) score = 4
  else if (entropy >= 60 && password.length >= 12 && classes >= 3 && !common) score = 3
  else if (entropy >= 40 && password.length >= 8 && !common) score = 2
  else if (entropy >= 28 && !common) score = 1

  const checks: PasswordCheck[] = [
    { label: 'At least 12 characters', ok: password.length >= 12 },
    { label: 'Lowercase letter', ok: lower },
    { label: 'Uppercase letter', ok: upper },
    { label: 'Number', ok: digit },
    { label: 'Symbol', ok: symbol },
    { label: 'Not a common password', ok: !common },
    { label: 'No repeated characters like aaa', ok: !repeated },
    { label: 'No simple sequence like abc or 123', ok: !sequential },
  ]

  const suggestions: string[] = []
  if (password.length < 12) suggestions.push('Use at least 12 characters. Length helps more than a single symbol.')
  if (classes < 3) suggestions.push('Mix lowercase, uppercase, numbers, and symbols.')
  if (common) suggestions.push('This is a commonly used password. Choose something unique.')
  if (repeated) suggestions.push('Avoid repeating the same character several times.')
  if (sequential) suggestions.push('Avoid keyboard or alphabet sequences.')
  if (suggestions.length === 0) suggestions.push('This password meets the checks above. A password manager can store a longer unique one.')

  return {
    score,
    label: LABELS[score],
    entropy,
    crackTime: crackTime(entropy),
    checks,
    suggestions,
  }
}

function hasSequence(password: string): boolean {
  const lower = password.toLowerCase()
  const rows = ['abcdefghijklmnopqrstuvwxyz', '0123456789', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm']
  for (const row of rows) {
    for (let index = 0; index <= row.length - 3; index += 1) {
      const part = row.slice(index, index + 3)
      const reversed = [...part].reverse().join('')
      if (lower.includes(part) || lower.includes(reversed)) return true
    }
  }
  return false
}

function crackTime(entropy: number): string {
  const guesses = 2 ** Math.min(entropy, 64) / 2
  const seconds = guesses / 1e10
  if (entropy > 64 || seconds > 60 * 60 * 24 * 365 * 1000) return 'centuries at a fast offline guess rate'
  if (seconds < 1) return 'less than a second'
  if (seconds < 60) return `${Math.round(seconds)} seconds`
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`
  if (seconds < 86400 * 365) return `${Math.round(seconds / 86400)} days`
  return `${Math.round(seconds / (86400 * 365))} years`
}
