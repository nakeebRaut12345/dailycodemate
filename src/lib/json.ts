export type JsonResult =
  | {
      ok: true
      text: string
      summary: string
    }
  | {
      ok: false
      error: string
    }

export function formatJson(
  input: string,
  space: number | 0,
  sortKeys: boolean,
): JsonResult {
  const source = input.trim()
  if (!source) {
    return { ok: false, error: 'Paste JSON to format it.' }
  }

  let value: unknown
  try {
    value = JSON.parse(source)
  } catch (error) {
    const message = error instanceof SyntaxError ? error.message : 'Invalid JSON'
    return { ok: false, error: message }
  }

  const prepared = sortKeys ? sortJson(value) : value
  const text = space === 0 ? JSON.stringify(prepared) : JSON.stringify(prepared, null, space)
  return { ok: true, text, summary: describeJson(value) }
}

function describeJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `Array · ${value.length} ${value.length === 1 ? 'item' : 'items'}`
  }
  if (value !== null && typeof value === 'object') {
    const keys = Object.keys(value).length
    return `Object · ${keys} ${keys === 1 ? 'key' : 'keys'}`
  }
  return typeof value
}

function sortJson(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJson)
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>
    return Object.keys(record)
      .sort((a, b) => a.localeCompare(b))
      .reduce<Record<string, unknown>>((sorted, key) => {
        sorted[key] = sortJson(record[key])
        return sorted
      }, {})
  }
  return value
}
