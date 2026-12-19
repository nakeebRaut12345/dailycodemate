import { Fragment, type ReactNode } from 'react'

const removedClass = 'rounded bg-danger-soft px-1 text-danger'
const addedClass = 'rounded bg-ok-soft px-1 text-ok'

export function JsonDiffView({ left, right }: { left: unknown; right: unknown }) {
  return <ValueDiff left={left} right={right} hasLeft hasRight indent={0} />
}

function ValueDiff({
  left,
  right,
  hasLeft,
  hasRight,
  indent,
}: {
  left: unknown
  right: unknown
  hasLeft: boolean
  hasRight: boolean
  indent: number
}) {
  if (hasLeft && !hasRight) return <Mark tone="removed">{formatBlock(left, indent)}</Mark>
  if (!hasLeft && hasRight) return <Mark tone="added">{formatBlock(right, indent)}</Mark>
  if (sameJson(left, right)) return <>{formatBlock(left, indent)}</>
  if (isRecord(left) && isRecord(right)) return <ObjectDiff left={left} right={right} indent={indent} />
  if (Array.isArray(left) && Array.isArray(right)) return <ArrayDiff left={left} right={right} indent={indent} />
  return (
    <>
      <Mark tone="removed">{JSON.stringify(left)}</Mark> <Mark tone="added">{JSON.stringify(right)}</Mark>
    </>
  )
}

function ObjectDiff({
  left,
  right,
  indent,
}: {
  left: Record<string, unknown>
  right: Record<string, unknown>
  indent: number
}) {
  const keys = [...Object.keys(left), ...Object.keys(right).filter((key) => !Object.hasOwn(left, key))]
  return (
    <>
      {'{\n'}
      {keys.map((key) => {
        const hasLeft = Object.hasOwn(left, key)
        const hasRight = Object.hasOwn(right, key)
        return (
          <Fragment key={key}>
            {pad(indent + 1)}
            {hasLeft && !hasRight ? (
              <Mark tone="removed">
                {JSON.stringify(key)}
                {': '}
                {formatBlock(left[key], indent + 1)}
              </Mark>
            ) : !hasLeft && hasRight ? (
              <Mark tone="added">
                {JSON.stringify(key)}
                {': '}
                {formatBlock(right[key], indent + 1)}
              </Mark>
            ) : (
              <>
                {JSON.stringify(key)}
                {': '}
                <ValueDiff left={left[key]} right={right[key]} hasLeft hasRight indent={indent + 1} />
              </>
            )}
            {',\n'}
          </Fragment>
        )
      })}
      {pad(indent)}
      {'}'}
    </>
  )
}

function ArrayDiff({ left, right, indent }: { left: unknown[]; right: unknown[]; indent: number }) {
  const length = Math.max(left.length, right.length)
  return (
    <>
      {'[\n'}
      {Array.from({ length }, (_, index) => (
        <Fragment key={index}>
          {pad(indent + 1)}
          <ValueDiff
            left={left[index]}
            right={right[index]}
            hasLeft={index < left.length}
            hasRight={index < right.length}
            indent={indent + 1}
          />
          {',\n'}
        </Fragment>
      ))}
      {pad(indent)}
      {']'}
    </>
  )
}

function Mark({ tone, children }: { tone: 'added' | 'removed'; children: ReactNode }) {
  return <span className={tone === 'added' ? addedClass : removedClass}>{children}</span>
}

function formatBlock(value: unknown, indent: number): string {
  const text = JSON.stringify(value, null, 2) ?? 'null'
  const extra = pad(indent)
  return text.replaceAll('\n', `\n${extra}`)
}

function pad(indent: number): string {
  return '  '.repeat(indent)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function sameJson(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((item, index) => sameJson(item, right[index]))
  }
  if (isRecord(left) && isRecord(right)) {
    const leftKeys = Object.keys(left)
    const rightKeys = Object.keys(right)
    return (
      leftKeys.length === rightKeys.length &&
      leftKeys.every((key) => Object.hasOwn(right, key) && sameJson(left[key], right[key]))
    )
  }
  return false
}
