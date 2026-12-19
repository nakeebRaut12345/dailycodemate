export type TextDiffKind = 'equal' | 'added' | 'removed' | 'changed'

export type TextDiffPart = {
  kind: 'equal' | 'added' | 'removed'
  text: string
}

export type TextDiffRow = {
  kind: TextDiffKind
  leftNumber: number | null
  rightNumber: number | null
  left: string
  right: string
  parts: TextDiffPart[]
}

export type TextDiffResult =
  | {
      ok: true
      equal: boolean
      rows: TextDiffRow[]
      added: number
      removed: number
      changed: number
    }
  | {
      ok: false
      error: string
    }

const MAX_LINES = 2000

export function compareText(leftInput: string, rightInput: string): TextDiffResult {
  if (!leftInput && !rightInput) {
    return { ok: false, error: 'Paste text on both sides to compare.' }
  }

  const leftLines = splitLines(leftInput)
  const rightLines = splitLines(rightInput)
  if (leftLines.length > MAX_LINES || rightLines.length > MAX_LINES) {
    return { ok: false, error: `Each side can have at most ${MAX_LINES} lines.` }
  }

  const rows = diffLines(leftLines, rightLines)
  const added = rows.filter((row) => row.kind === 'added').length
  const removed = rows.filter((row) => row.kind === 'removed').length
  const changed = rows.filter((row) => row.kind === 'changed').length
  return {
    ok: true,
    equal: added === 0 && removed === 0 && changed === 0,
    rows,
    added,
    removed,
    changed,
  }
}

export function formatTextDiffReport(rows: TextDiffRow[]): string {
  if (rows.every((row) => row.kind === 'equal')) return 'The two texts are identical.'
  return rows
    .filter((row) => row.kind !== 'equal')
    .map((row) => {
      if (row.kind === 'added') return `+ ${row.right}`
      if (row.kind === 'removed') return `- ${row.left}`
      return `- ${row.left}\n+ ${row.right}`
    })
    .join('\n')
}

function splitLines(text: string): string[] {
  if (!text) return []
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
}

function diffLines(left: string[], right: string[]): TextDiffRow[] {
  const table = lcsTable(left, right)
  const rows: TextDiffRow[] = []
  let i = 0
  let j = 0
  let leftNumber = 1
  let rightNumber = 1

  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) {
      rows.push({
        kind: 'equal',
        leftNumber,
        rightNumber,
        left: left[i],
        right: right[j],
        parts: [{ kind: 'equal', text: left[i] }],
      })
      i += 1
      j += 1
      leftNumber += 1
      rightNumber += 1
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      rows.push({
        kind: 'removed',
        leftNumber,
        rightNumber: null,
        left: left[i],
        right: '',
        parts: [{ kind: 'removed', text: left[i] }],
      })
      i += 1
      leftNumber += 1
    } else {
      rows.push({
        kind: 'added',
        leftNumber: null,
        rightNumber,
        left: '',
        right: right[j],
        parts: [{ kind: 'added', text: right[j] }],
      })
      j += 1
      rightNumber += 1
    }
  }

  while (i < left.length) {
    rows.push({
      kind: 'removed',
      leftNumber,
      rightNumber: null,
      left: left[i],
      right: '',
      parts: [{ kind: 'removed', text: left[i] }],
    })
    i += 1
    leftNumber += 1
  }

  while (j < right.length) {
    rows.push({
      kind: 'added',
      leftNumber: null,
      rightNumber,
      left: '',
      right: right[j],
      parts: [{ kind: 'added', text: right[j] }],
    })
    j += 1
    rightNumber += 1
  }

  return pairChanges(rows)
}

function pairChanges(rows: TextDiffRow[]): TextDiffRow[] {
  const paired: TextDiffRow[] = []
  for (let index = 0; index < rows.length; index += 1) {
    const current = rows[index]
    const next = rows[index + 1]
    if (current.kind === 'removed' && next?.kind === 'added') {
      paired.push({
        kind: 'changed',
        leftNumber: current.leftNumber,
        rightNumber: next.rightNumber,
        left: current.left,
        right: next.right,
        parts: diffWords(current.left, next.right),
      })
      index += 1
    } else {
      paired.push(current)
    }
  }
  return paired
}

function diffWords(left: string, right: string): TextDiffPart[] {
  const leftParts = splitWords(left)
  const rightParts = splitWords(right)
  const table = lcsTable(leftParts, rightParts)
  const parts: TextDiffPart[] = []
  let i = 0
  let j = 0

  while (i < leftParts.length && j < rightParts.length) {
    if (leftParts[i] === rightParts[j]) {
      parts.push({ kind: 'equal', text: leftParts[i] })
      i += 1
      j += 1
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      parts.push({ kind: 'removed', text: leftParts[i] })
      i += 1
    } else {
      parts.push({ kind: 'added', text: rightParts[j] })
      j += 1
    }
  }

  while (i < leftParts.length) {
    parts.push({ kind: 'removed', text: leftParts[i] })
    i += 1
  }
  while (j < rightParts.length) {
    parts.push({ kind: 'added', text: rightParts[j] })
    j += 1
  }
  return parts
}

function splitWords(text: string): string[] {
  return text.split(/(\s+)/).filter((part) => part.length > 0)
}

function lcsTable(left: string[], right: string[]): number[][] {
  const table = Array.from({ length: left.length + 1 }, () => Array<number>(right.length + 1).fill(0))
  for (let i = left.length - 1; i >= 0; i -= 1) {
    for (let j = right.length - 1; j >= 0; j -= 1) {
      table[i][j] = left[i] === right[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
    }
  }
  return table
}
