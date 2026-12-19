export type RegexPiece = {
  source: string
  meaning: string
  example: string
  prefix?: string
  suffix?: string
  children?: RegexPiece[]
}

export type RegexExplainResult =
  | {
      ok: true
      pattern: string
      flags: string
      flagNotes: string[]
      pieces: RegexPiece[]
      example: string | null
    }
  | { ok: false; error: string }

export type RegexMatch = {
  text: string
  index: number
  groups: { name: string; value: string }[]
}

export type RegexTestResult =
  | { ok: true; matches: RegexMatch[]; truncated: boolean }
  | { ok: false; error: string }

const FLAG_ORDER = 'dgimsuvy'
const FLAG_NOTES: Record<string, string> = {
  d: 'd records the start and end of each group',
  g: 'g finds every match instead of stopping after the first',
  i: 'i matches letters without caring about case',
  m: 'm lets ^ and $ match the start and end of a line',
  s: 's lets . match a newline',
  u: 'u turns on Unicode mode',
  v: 'v turns on Unicode sets mode',
  y: 'y matches only at lastIndex',
}

const MAX_MATCHES = 100

export function normalizeFlags(flags: string): string {
  return FLAG_ORDER.split('')
    .filter((flag) => flags.includes(flag))
    .join('')
}

export function readRegexSource(value: string): { pattern: string; flags: string } | null {
  if (!value.trim().startsWith('/')) return null
  try {
    return splitRegexLiteral(value)
  } catch {
    return null
  }
}

export function formatRegexLiteral(pattern: string, flags: string): string {
  let body = ''
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern[index]
    body += char === '/' && pattern[index - 1] !== '\\' ? '\\/' : char
  }
  return `/${body}/${normalizeFlags(flags)}`
}

export function testRegex(pattern: string, flags: string, text: string): RegexTestResult {
  if (!pattern) return { ok: false, error: 'Enter a pattern.' }

  let regex: RegExp
  try {
    regex = new RegExp(pattern, normalizeFlags(flags))
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid regular expression.' }
  }

  const matches: RegexMatch[] = []
  const global = regex.global
  if (!global && !regex.sticky) {
    const match = regex.exec(text)
    if (match) matches.push(toMatch(match))
    return { ok: true, matches, truncated: false }
  }

  if (global) {
    for (const match of text.matchAll(regex)) {
      matches.push(toMatch(match))
      if (matches.length >= MAX_MATCHES) break
    }
    return { ok: true, matches, truncated: matches.length >= MAX_MATCHES }
  }

  regex.lastIndex = 0
  while (matches.length < MAX_MATCHES) {
    const match = regex.exec(text)
    if (!match) break
    matches.push(toMatch(match))
    if (match[0].length === 0) regex.lastIndex += 1
  }
  return { ok: true, matches, truncated: matches.length >= MAX_MATCHES }
}

export function explainRegex(input: string): RegexExplainResult {
  try {
    const { pattern, flags } = splitRegexLiteral(input)
    const parser = new Parser(pattern, flags)
    const pieces = parser.parseAlternation()
    if (parser.index !== pattern.length) {
      const rest = pattern.slice(parser.index, parser.index + 16)
      return { ok: false, error: `Could not read the pattern near "${rest}".` }
    }
    const example = realize(pieces).text
    return {
      ok: true,
      pattern,
      flags,
      flagNotes: flags.split('').map((flag) => FLAG_NOTES[flag]).filter(Boolean),
      pieces,
      example: exampleMatches(pattern, flags, example) ? example : null,
    }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Could not read this regular expression.' }
  }
}

function splitRegexLiteral(input: string): { pattern: string; flags: string } {
  const source = input.trim()
  if (!source.startsWith('/')) return { pattern: source, flags: '' }

  let index = 1
  let escaped = false
  while (index < source.length) {
    const char = source[index]
    if (escaped) {
      escaped = false
      index += 1
      continue
    }
    if (char === '\\') {
      escaped = true
      index += 1
      continue
    }
    if (char === '/') {
      const flags = source.slice(index + 1)
      if (!/^[dgimsuvy]*$/i.test(flags) || flags !== flags.toLowerCase()) {
        throw new Error('Flags can only be d, g, i, m, s, u, v, or y.')
      }
      return { pattern: source.slice(1, index), flags }
    }
    index += 1
  }
  throw new Error('This regex literal is missing its closing /.')
}

function toMatch(match: RegExpMatchArray): RegexMatch {
  const groups: { name: string; value: string }[] = []
  for (let index = 1; index < match.length; index += 1) {
    const value = match[index]
    if (value !== undefined) groups.push({ name: String(index), value })
  }
  for (const [name, value] of Object.entries(match.groups ?? {})) {
    if (value !== undefined) groups.push({ name, value })
  }
  return { text: match[0], index: match.index ?? 0, groups }
}

class Parser {
  index = 0
  captures: string[] = []
  named = new Map<string, string>()
  source: string
  flags: string

  constructor(source: string, flags: string) {
    this.source = source
    this.flags = flags
  }

  parseAlternation(stop?: string): RegexPiece[] {
    const start = this.index
    const branches: RegexPiece[][] = []
    let current: RegexPiece[] = []

    while (this.index < this.source.length) {
      if (stop && this.source[this.index] === stop) break
      if (this.source[this.index] === '|') {
        branches.push(current)
        current = []
        this.index += 1
        continue
      }
      if (this.source[this.index] === ')') {
        throw new Error('This pattern has a ) without a matching (.')
      }
      const start = this.index
      const atom = this.parseAtom()
      if (!atom) break
      current.push(this.attachQuantifier(atom, start))
    }

    branches.push(current)
    if (branches.length === 1) return flattenSequence(current)
    const children = branches.map((branch) => sequencePiece(branch))
    const first = children[0]
    return [
      {
        source: this.source.slice(start, this.index),
        meaning: 'one of these alternatives',
        example: first?.example ?? '',
        prefix: first?.prefix,
        suffix: first?.suffix,
        children,
      },
    ]
  }

  private parseAtom(): RegexPiece | null {
    if (this.index >= this.source.length) return null
    const char = this.source[this.index]
    if (char === '|' || char === ')' || char === '*' || char === '+' || char === '?') {
      if (char === '*' || char === '+' || char === '?') {
        throw new Error(`"${char}" needs something to repeat.`)
      }
      return null
    }
    if (char === '(') return this.parseGroup()
    if (char === '[') return this.parseClass()
    if (char === '\\') return this.parseEscape(false)
    if (char === '.') {
      this.index += 1
      return {
        source: '.',
        meaning: this.flags.includes('s') ? 'any character, including a newline' : 'any character except a newline',
        example: 'a',
      }
    }
    if (char === '^') {
      this.index += 1
      return {
        source: '^',
        meaning: this.flags.includes('m') ? 'the start of a line' : 'the start of the text',
        example: '',
      }
    }
    if (char === '$') {
      this.index += 1
      return {
        source: '$',
        meaning: this.flags.includes('m') ? 'the end of a line' : 'the end of the text',
        example: '',
      }
    }
    if (char === '{') throw new Error('Incomplete quantifier.')
    return this.parseLiteral()
  }

  private parseLiteral(): RegexPiece {
    const start = this.index
    while (this.index < this.source.length && !'()[\\|^$.*+?{}'.includes(this.source[this.index])) {
      this.index += 1
    }
    const source = this.source.slice(start, this.index)
    return {
      source,
      meaning: source.length === 1 ? `the character "${source}"` : `the text "${source}"`,
      example: source,
    }
  }

  private parseGroup(): RegexPiece {
    const start = this.index
    this.index += 1
    let meaning = 'a capturing group'
    let kind: 'capture' | 'group' | 'ahead' | 'behind' | 'negative' = 'capture'
    let captureAt = -1
    let groupName = ''
    if (this.source.startsWith('?:', this.index)) {
      meaning = 'a group that does not capture'
      kind = 'group'
      this.index += 2
    } else if (this.source.startsWith('?=', this.index)) {
      meaning = 'a lookahead: this must come next, and it is not consumed'
      kind = 'ahead'
      this.index += 2
    } else if (this.source.startsWith('?!', this.index)) {
      meaning = 'a negative lookahead: this must not come next'
      kind = 'negative'
      this.index += 2
    } else if (this.source.startsWith('?<=', this.index)) {
      meaning = 'a lookbehind: this must come just before, and it is not consumed'
      kind = 'behind'
      this.index += 3
    } else if (this.source.startsWith('?<!', this.index)) {
      meaning = 'a negative lookbehind: this must not come just before'
      kind = 'negative'
      this.index += 3
    } else if (this.source.startsWith('?<', this.index)) {
      const end = this.source.indexOf('>', this.index + 2)
      if (end === -1) throw new Error('This named group is missing its >.')
      groupName = this.source.slice(this.index + 2, end)
      meaning = `a capturing group named "${groupName}"`
      this.index = end + 1
    } else if (this.source[this.index] === '?') {
      throw new Error('This group extension is not supported.')
    }

    if (kind === 'capture') {
      captureAt = this.captures.length
      this.captures.push('')
    }

    const children = this.parseAlternation(')')
    if (this.source[this.index] !== ')') throw new Error('This group is missing its closing ).')
    this.index += 1
    const inner = realize(children).text
    if (captureAt >= 0) this.captures[captureAt] = inner
    if (groupName) this.named.set(groupName, inner)
    return {
      source: this.source.slice(start, this.index),
      meaning,
      children,
      example: kind === 'capture' || kind === 'group' ? inner : '',
      prefix: kind === 'behind' ? inner : undefined,
      suffix: kind === 'ahead' ? inner : undefined,
    }
  }

  private parseClass(): RegexPiece {
    const start = this.index
    this.index += 1
    const negated = this.source[this.index] === '^'
    if (negated) this.index += 1
    const parts: string[] = []
    const included: string[] = []
    let first = true
    let closed = false

    while (this.index < this.source.length) {
      if (this.source[this.index] === ']' && !first) {
        this.index += 1
        closed = true
        break
      }
      first = false
      if (this.source[this.index] === '\\') {
        const escaped = this.parseEscape(true)
        parts.push(escaped.meaning)
        included.push(escaped.example)
        continue
      }
      const next = this.source[this.index + 1]
      const after = this.source[this.index + 2]
      if (next === '-' && after && after !== ']') {
        parts.push(`"${this.source[this.index]}" through "${after}"`)
        const from = this.source[this.index].codePointAt(0) ?? 0
        const to = after.codePointAt(0) ?? from
        for (let code = from; code <= to && code < from + 80; code += 1) included.push(String.fromCodePoint(code))
        this.index += 3
        continue
      }
      parts.push(`"${this.source[this.index]}"`)
      included.push(this.source[this.index])
      this.index += 1
    }

    if (!closed) throw new Error('This character class is missing its closing ].')
    const list = parts.join(', ') || 'nothing'
    const source = this.source.slice(start, this.index)
    return {
      source,
      meaning: negated ? `any character except ${list}` : `any one of ${list}`,
      example: classExample(source, negated, included, this.flags),
    }
  }

  private parseEscape(inClass: boolean): RegexPiece {
    const start = this.index
    this.index += 1
    const code = this.source[this.index]
    if (!code) throw new Error('This escape is missing its character.')
    this.index += 1

    if (code === 'p' || code === 'P') {
      if (this.source[this.index] !== '{') throw new Error('A Unicode property escape needs {…}.')
      const end = this.source.indexOf('}', this.index + 1)
      if (end === -1) throw new Error('This Unicode property escape is missing its }.')
      const name = this.source.slice(this.index + 1, end)
      this.index = end + 1
      return {
        source: this.source.slice(start, this.index),
        meaning: `${code === 'P' ? 'a character without' : 'a character with'} Unicode property ${name}`,
        example: code === 'P' && name.toLowerCase() === 'l' ? '1' : 'a',
      }
    }

    if (code === 'u' && this.source[this.index] === '{') {
      const end = this.source.indexOf('}', this.index + 1)
      if (end === -1) throw new Error('This Unicode escape is missing its }.')
      const hex = this.source.slice(this.index + 1, end)
      this.index = end + 1
      return {
        source: this.source.slice(start, this.index),
        meaning: `the Unicode character U+${hex}`,
        example: hexChar(hex),
      }
    }

    if (code === 'x' && /^[0-9a-fA-F]{2}/.test(this.source.slice(this.index))) {
      const hex = this.source.slice(this.index, this.index + 2)
      this.index += 2
      return {
        source: this.source.slice(start, this.index),
        meaning: `the character with code 0x${hex}`,
        example: hexChar(hex),
      }
    }

    if (code === 'u' && /^[0-9a-fA-F]{4}/.test(this.source.slice(this.index))) {
      const hex = this.source.slice(this.index, this.index + 4)
      this.index += 4
      return {
        source: this.source.slice(start, this.index),
        meaning: `the Unicode character U+${hex}`,
        example: hexChar(hex),
      }
    }

    if (code === 'k' && this.source[this.index] === '<') {
      const end = this.source.indexOf('>', this.index + 1)
      if (end === -1) throw new Error('This named backreference is missing its >.')
      const name = this.source.slice(this.index + 1, end)
      this.index = end + 1
      return {
        source: this.source.slice(start, this.index),
        meaning: `the text captured by the group "${name}"`,
        example: this.named.get(name) || 'a',
      }
    }

    if (/[1-9]/.test(code)) {
      return {
        source: this.source.slice(start, this.index),
        meaning: `the text captured by group ${code}`,
        example: this.captures[Number(code) - 1] || 'a',
      }
    }

    const simple: Record<string, { meaning: string; example: string }> = {
      d: { meaning: 'a digit', example: '4' },
      D: { meaning: 'a character that is not a digit', example: 'A' },
      w: { meaning: 'a word character (letter, digit, or _)', example: 'a' },
      W: { meaning: 'a character that is not a word character', example: '!' },
      s: { meaning: 'whitespace', example: ' ' },
      S: { meaning: 'a character that is not whitespace', example: 'a' },
      n: { meaning: 'a newline', example: '\n' },
      r: { meaning: 'a carriage return', example: '\r' },
      t: { meaning: 'a tab', example: '\t' },
      f: { meaning: 'a form feed', example: '\f' },
      v: { meaning: 'a vertical tab', example: '\v' },
      '0': { meaning: 'a null character', example: '\0' },
      b: { meaning: inClass ? 'a backspace' : 'a word boundary', example: inClass ? '\b' : '' },
      B: { meaning: 'a position that is not a word boundary', example: '' },
    }
    const known = simple[code]
    return {
      source: this.source.slice(start, this.index),
      meaning: known?.meaning ?? `the character "${escapeChar(code)}"`,
      example: known?.example ?? code,
    }
  }

  private attachQuantifier(atom: RegexPiece, start: number): RegexPiece {
    const char = this.source[this.index]
    let meaning = ''
    if (char === '*') meaning = 'zero or more'
    else if (char === '+') meaning = 'one or more'
    else if (char === '?') meaning = 'optional'
    else if (char === '{') meaning = this.readBrace()
    else return atom

    if (char !== '{') this.index += 1
    let appetite = 'taking as many as possible'
    if (this.source[this.index] === '?') {
      appetite = 'taking as few as possible'
      this.index += 1
    } else if (this.source[this.index] === '+') {
      appetite = 'without giving characters back'
      this.index += 1
    }

    const unit = realize([atom]).text
    return {
      source: this.source.slice(start, this.index),
      meaning: `${meaning}, ${appetite}`,
      example: unit.repeat(exampleCount(meaning)),
      children: [atom],
    }
  }

  private readBrace(): string {
    const rest = this.source.slice(this.index)
    const match = /^\{(\d+)(?:,(\d*))?\}/.exec(rest)
    if (!match) throw new Error('Incomplete quantifier.')
    this.index += match[0].length
    const min = match[1]
    if (match[2] === undefined) return `exactly ${min}`
    if (match[2] === '') return `${min} or more`
    return `from ${min} to ${match[2]}`
  }
}

function flattenSequence(pieces: RegexPiece[]): RegexPiece[] {
  if (pieces.length === 0) return [{ source: '', meaning: 'an empty match', example: '' }]
  return pieces
}

function sequencePiece(pieces: RegexPiece[]): RegexPiece {
  const flat = flattenSequence(pieces)
  if (flat.length === 1) return flat[0]
  return {
    source: flat.map((piece) => piece.source).join(''),
    meaning: 'these parts, in order',
    example: realize(flat).text,
    children: flat,
  }
}

function realize(pieces: RegexPiece[]): { text: string } {
  let text = ''
  let suffix = ''
  for (const piece of pieces) {
    if (piece.prefix && !text.endsWith(piece.prefix)) text += piece.prefix
    if (suffix) {
      if (piece.example.startsWith(suffix)) suffix = ''
      else if (piece.example && suffix.startsWith(piece.example)) suffix = suffix.slice(piece.example.length)
      else {
        text += suffix
        suffix = ''
      }
    }
    text += piece.example
    if (piece.suffix) suffix += piece.suffix
  }
  return { text: text + suffix }
}

function exampleCount(meaning: string): number {
  const limit = 32
  if (meaning === 'zero or more' || meaning === 'one or more' || meaning === 'optional') return 1
  const exact = /^exactly (\d+)/.exec(meaning)
  if (exact) return Math.min(limit, Number(exact[1]))
  const atLeast = /^(\d+) or more/.exec(meaning)
  if (atLeast) return Math.min(limit, Math.max(1, Number(atLeast[1])))
  const range = /^from (\d+) to (\d+)/.exec(meaning)
  if (range) {
    const min = Number(range[1])
    const max = Number(range[2])
    if (min === 0) return max === 0 ? 0 : 1
    return Math.min(limit, min)
  }
  return 1
}

function classExample(source: string, negated: boolean, included: string[], flags: string): string {
  const candidates = negated
    ? [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_!']
    : included.filter((char) => char.length === 1)
  const patternFlags = flags.replace(/[gyd]/g, '')
  for (const candidate of candidates) {
    if (!candidate || candidate === '\0') continue
    try {
      if (new RegExp(source, patternFlags).test(candidate)) return candidate
    } catch {
      return candidate
    }
  }
  return negated ? '!' : 'a'
}

function exampleMatches(pattern: string, flags: string, example: string): boolean {
  if (!pattern) return example === ''
  try {
    return new RegExp(pattern, flags.replace(/[gyd]/g, '')).test(example)
  } catch {
    return false
  }
}

function hexChar(hex: string): string {
  const code = Number.parseInt(hex, 16)
  return Number.isFinite(code) ? String.fromCodePoint(code) : 'a'
}

function escapeChar(char: string): string {
  if (char === '\n') return '\\n'
  if (char === '\r') return '\\r'
  return char
}
