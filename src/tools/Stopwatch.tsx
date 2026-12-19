import { useEffect, useRef, useState } from 'react'
import { actionsClass, buttonClass, primaryButtonClass } from '../ui'

type Lap = {
  total: number
  split: number
}

export function Stopwatch() {
  const frameRef = useRef(0)
  const startedAtRef = useRef(0)
  const accumulatedRef = useRef(0)
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [laps, setLaps] = useState<Lap[]>([])

  useEffect(() => {
    if (!running) return

    const tick = () => {
      setElapsed(accumulatedRef.current + (performance.now() - startedAtRef.current))
      frameRef.current = requestAnimationFrame(tick)
    }
    frameRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameRef.current)
  }, [running])

  function start() {
    startedAtRef.current = performance.now()
    setRunning(true)
  }

  function pause() {
    const next = accumulatedRef.current + (performance.now() - startedAtRef.current)
    accumulatedRef.current = next
    setElapsed(next)
    setRunning(false)
  }

  function reset() {
    accumulatedRef.current = 0
    startedAtRef.current = 0
    setElapsed(0)
    setRunning(false)
    setLaps([])
  }

  function lap() {
    if (!running && elapsed === 0) return
    const previous = laps[0]?.total ?? 0
    setLaps((current) => [{ total: elapsed, split: elapsed - previous }, ...current])
  }

  return (
    <div>
      <div className={`${actionsClass} mb-4`}>
        {running ? (
          <button type="button" className={primaryButtonClass} onClick={pause}>
            Pause
          </button>
        ) : (
          <button type="button" className={primaryButtonClass} onClick={start}>
            {elapsed === 0 ? 'Start' : 'Resume'}
          </button>
        )}
        <button type="button" className={buttonClass} onClick={lap} disabled={!running && elapsed === 0}>
          Lap
        </button>
        <button type="button" className={buttonClass} onClick={reset} disabled={!running && elapsed === 0 && laps.length === 0}>
          Reset
        </button>
      </div>

      <p className="mb-4 text-sm text-muted">The stopwatch runs in this browser.</p>

      <div className="mb-4 flex min-h-40 items-center justify-center rounded-xl border border-line bg-panel px-4 py-8">
        <p className="font-mono text-4xl tracking-tight text-ink sm:text-6xl" aria-live="polite">
          {formatTime(elapsed)}
        </p>
      </div>

      {laps.length > 0 ? (
        <ol className="flex flex-col gap-2">
          {laps.map((item, index) => (
            <li
              key={`${item.total}-${index}`}
              className="flex items-center justify-between gap-3 rounded-[10px] border border-line bg-panel px-3 py-2.5"
            >
              <span className="text-sm text-muted">Lap {laps.length - index}</span>
              <span className="font-mono text-sm text-ink">{formatTime(item.split)}</span>
              <span className="font-mono text-sm text-muted">{formatTime(item.total)}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  )
}

function formatTime(ms: number): string {
  const totalCentiseconds = Math.floor(ms / 10)
  const centiseconds = totalCentiseconds % 100
  const totalSeconds = Math.floor(totalCentiseconds / 100)
  const seconds = totalSeconds % 60
  const totalMinutes = Math.floor(totalSeconds / 60)
  const minutes = totalMinutes % 60
  const hours = Math.floor(totalMinutes / 60)
  const pad = (value: number) => String(value).padStart(2, '0')
  if (hours > 0) return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}.${pad(centiseconds)}`
  return `${pad(minutes)}:${pad(seconds)}.${pad(centiseconds)}`
}
