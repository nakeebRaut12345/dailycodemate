export const textCases = [
  ['keep', 'Keep case'],
  ['lower', 'lowercase'],
  ['upper', 'UPPERCASE'],
  ['title', 'Title Case'],
  ['sentence', 'Sentence case'],
  ['camel', 'camelCase'],
  ['pascal', 'PascalCase'],
  ['snake', 'snake_case'],
  ['kebab', 'kebab-case'],
  ['constant', 'CONSTANT_CASE'],
] as const

export const textJoins = [
  ['lines', 'One per line'],
  ['comma', 'Comma separated'],
  ['quoted', "Quoted: 'a', 'b'"],
  ['sql', "SQL IN ('a', 'b')"],
  ['json', 'JSON array'],
] as const

export const textSorts = [
  ['keep', 'Keep order'],
  ['asc', 'Sort A → Z'],
  ['desc', 'Sort Z → A'],
] as const

export type TextCase = (typeof textCases)[number][0]
export type TextJoin = (typeof textJoins)[number][0]
export type TextSort = (typeof textSorts)[number][0]

export type TextFormatOptions = {
  textCase: TextCase
  join: TextJoin
  sort: TextSort
  trimLines: boolean
  collapseSpaces: boolean
  removeEmpty: boolean
  unique: boolean
}

export type TextStats = {
  characters: number
  words: number
  lines: number
}

const identifierCases = new Set<TextCase>(['camel', 'pascal', 'snake', 'kebab', 'constant'])

export function formatText(input: string, options: TextFormatOptions): string {
  if (!input) return ''
  const lines = splitLines(input).map((line) => cleanLine(line, options))
  const kept = options.removeEmpty ? lines.filter((line) => line.length > 0) : lines
  const cased = kept.map((line) => applyCase(line, options.textCase))
  const unique = options.unique ? uniqueLines(cased) : cased
  const sorted = sortLines(unique, options.sort)
  return joinLines(sorted, options.join)
}

export function textStats(value: string): TextStats {
  const trimmed = value.trim()
  return {
    characters: value.length,
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    lines: value.length === 0 ? 0 : splitLines(value).length,
  }
}

function splitLines(value: string): string[] {
  return value.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
}

function cleanLine(line: string, options: TextFormatOptions): string {
  let next = line
  if (options.collapseSpaces) next = next.replace(/[^\S\n]+/g, ' ')
  if (options.trimLines) next = next.trim()
  return next
}

function uniqueLines(lines: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const line of lines) {
    if (seen.has(line)) continue
    seen.add(line)
    result.push(line)
  }
  return result
}

function sortLines(lines: string[], sort: TextSort): string[] {
  if (sort === 'keep') return lines
  const next = [...lines]
  next.sort((left, right) => left.localeCompare(right, undefined, { sensitivity: 'base', numeric: true }))
  return sort === 'desc' ? next.reverse() : next
}

function applyCase(line: string, textCase: TextCase): string {
  if (!line || textCase === 'keep') return line
  if (textCase === 'lower') return line.toLowerCase()
  if (textCase === 'upper') return line.toUpperCase()
  if (textCase === 'title') return toTitleCase(line)
  if (textCase === 'sentence') return toSentenceCase(line)
  if (identifierCases.has(textCase)) return toIdentifier(line, textCase)
  return line
}

function toTitleCase(value: string): string {
  return value.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
}

function toSentenceCase(value: string): string {
  const lower = value.toLowerCase()
  return lower.replace(/(^\s*[a-z])|([.!?]\s+[a-z])/g, (match) => match.toUpperCase())
}

function toIdentifier(value: string, textCase: TextCase): string {
  const parts = splitWords(value)
  if (parts.length === 0) return value
  if (textCase === 'camel') {
    return parts
      .map((part, index) => (index === 0 ? part.toLowerCase() : capitalize(part)))
      .join('')
  }
  if (textCase === 'pascal') return parts.map(capitalize).join('')
  if (textCase === 'snake') return parts.map((part) => part.toLowerCase()).join('_')
  if (textCase === 'kebab') return parts.map((part) => part.toLowerCase()).join('-')
  return parts.map((part) => part.toUpperCase()).join('_')
}

function splitWords(value: string): string[] {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase()
}

function joinLines(lines: string[], join: TextJoin): string {
  if (join === 'lines') return lines.join('\n')
  const items = lines.filter((line) => line.length > 0)
  if (join === 'comma') return items.join(', ')
  if (join === 'quoted') return items.map(quoteSql).join(', ')
  if (join === 'sql') return items.length === 0 ? 'IN ()' : `IN (${items.map(quoteSql).join(', ')})`
  return JSON.stringify(items)
}

function quoteSql(value: string): string {
  return `'${value.replaceAll("'", "''")}'`
}
