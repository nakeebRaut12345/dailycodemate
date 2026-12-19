export type JsonDiffKind = 'added' | 'removed' | 'changed'

export type JsonDiff = {
  path: string
  kind: JsonDiffKind
  left?: string
  right?: string
}

export type JsonDiffResult =
  | {
      ok: true
      equal: boolean
      diffs: JsonDiff[]
      left: unknown
      right: unknown
    }
  | {
      ok: false
      error: string
    }

const MAX_DIFFS = 500

export function compareJson(leftInput: string, rightInput: string): JsonDiffResult {
  const left = parseSide(leftInput, 'left')
  if (!left.ok) return left
  const right = parseSide(rightInput, 'right')
  if (!right.ok) return right

  const diffs: JsonDiff[] = []
  walk(left.value, right.value, '$', diffs)
  return { ok: true, equal: diffs.length === 0, diffs, left: left.value, right: right.value }
}

export function formatDiffReport(diffs: JsonDiff[]): string {
  if (diffs.length === 0) return 'The two JSON values are identical.'
  return diffs
    .map((diff) => {
      if (diff.kind === 'added') return `+ ${diff.path} = ${diff.right}`
      if (diff.kind === 'removed') return `- ${diff.path} = ${diff.left}`
      return `~ ${diff.path}: ${diff.left} → ${diff.right}`
    })
    .join('\n')
}

function parseSide(
  input: string,
  side: 'left' | 'right',
): { ok: true; value: unknown } | { ok: false; error: string } {
  const source = input.trim()
  if (!source) {
    return { ok: false, error: `Paste JSON on the ${side} to compare.` }
  }
  try {
    return { ok: true, value: JSON.parse(source) }
  } catch (error) {
    const message = error instanceof SyntaxError ? error.message : 'Invalid JSON'
    return { ok: false, error: `${side === 'left' ? 'Left' : 'Right'} JSON: ${message}` }
  }
}

function walk(left: unknown, right: unknown, path: string, diffs: JsonDiff[]) {
  if (diffs.length >= MAX_DIFFS) return

  if (isPlainObject(left) && isPlainObject(right)) {
    const keys = new Set([...Object.keys(left), ...Object.keys(right)])
    for (const key of keys) {
      if (diffs.length >= MAX_DIFFS) return
      const next = childPath(path, key)
      const hasLeft = Object.prototype.hasOwnProperty.call(left, key)
      const hasRight = Object.prototype.hasOwnProperty.call(right, key)
      if (!hasLeft) {
        diffs.push({ path: next, kind: 'added', right: preview(right[key]) })
      } else if (!hasRight) {
        diffs.push({ path: next, kind: 'removed', left: preview(left[key]) })
      } else {
        walk(left[key], right[key], next, diffs)
      }
    }
    return
  }

  if (Array.isArray(left) && Array.isArray(right)) {
    const length = Math.max(left.length, right.length)
    for (let index = 0; index < length; index += 1) {
      if (diffs.length >= MAX_DIFFS) return
      const next = `${path}[${index}]`
      if (index >= left.length) {
        diffs.push({ path: next, kind: 'added', right: preview(right[index]) })
      } else if (index >= right.length) {
        diffs.push({ path: next, kind: 'removed', left: preview(left[index]) })
      } else {
        walk(left[index], right[index], next, diffs)
      }
    }
    return
  }

  if (!sameValue(left, right)) {
    diffs.push({ path, kind: 'changed', left: preview(left), right: preview(right) })
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function sameValue(left: unknown, right: unknown): boolean {
  return Object.is(left, right)
}

function preview(value: unknown): string {
  const text = JSON.stringify(value)
  if (text.length <= 120) return text
  return `${text.slice(0, 117)}...`
}

function childPath(path: string, key: string): string {
  if (/^[A-Za-z_$][\w$]*$/.test(key)) return `${path}.${key}`
  return `${path}[${JSON.stringify(key)}]`
}
