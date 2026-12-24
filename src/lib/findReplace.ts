export type FindReplaceOptions = {
  matchCase: boolean
  wholeWord: boolean
  useRegex: boolean
}

export type FindReplaceResult =
  | { ok: true; count: number; output: string }
  | { ok: false; error: string }

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function buildPattern(find: string, options: FindReplaceOptions): RegExp {
  const source = options.useRegex ? find : escapeRegExp(find)
  const wrapped = options.wholeWord ? `\\b(?:${source})\\b` : source
  const flags = options.matchCase ? 'g' : 'gi'
  return new RegExp(wrapped, flags)
}

export function findAndReplace(
  text: string,
  find: string,
  replace: string,
  options: FindReplaceOptions,
  replaceAll: boolean,
): FindReplaceResult {
  if (!find) return { ok: true, count: 0, output: text }

  let pattern: RegExp
  try {
    pattern = buildPattern(find, options)
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'That search pattern is not valid.' }
  }

  const matches = text.match(pattern)
  const count = matches?.length ?? 0
  if (!replaceAll || count === 0) return { ok: true, count, output: text }

  const output = options.useRegex ? text.replace(pattern, replace) : text.replace(pattern, () => replace)
  return { ok: true, count, output }
}
