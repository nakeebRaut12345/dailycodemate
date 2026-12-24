import { useEffect, useRef, useState } from 'react'
import { playBeep, prepareAlerts, resumeAlerts, speakAlert, unlockAudio, vibrateAlert } from '../lib/pomodoroAlert'
import {
  actionsClass,
  bannerOkClass,
  buttonClass,
  checkClass,
  inputClass,
  narrowFieldClass,
  primaryButtonClass,
  toolbarClass,
} from '../ui'

type Phase = 'work' | 'shortBreak' | 'longBreak'

const DEFAULTS = {
  work: 25,
  shortBreak: 5,
  longBreak: 15,
  rounds: 4,
}

export function Pomodoro() {
  const [workMinutes, setWorkMinutes] = useState(DEFAULTS.work)
  const [shortBreakMinutes, setShortBreakMinutes] = useState(DEFAULTS.shortBreak)
  const [longBreakMinutes, setLongBreakMinutes] = useState(DEFAULTS.longBreak)
  const [rounds, setRounds] = useState(DEFAULTS.rounds)
  const [soundOn, setSoundOn] = useState(true)
  const [voiceOn, setVoiceOn] = useState(true)
  const [autoStart, setAutoStart] = useState(true)
  const [phase, setPhase] = useState<Phase>('work')
  const [completed, setCompleted] = useState(0)
  const [running, setRunning] = useState(false)
  const [remainingMs, setRemainingMs] = useState(DEFAULTS.work * 60_000)
  const [message, setMessage] = useState('')
  const endsAtRef = useRef(0)
  const finishingRef = useRef(false)
  const runningRef = useRef(false)
  const phaseRef = useRef(phase)
  const completedRef = useRef(completed)
  const wakeLockRef = useRef<WakeLockSentinel | null>(null)
  const settingsRef = useRef({ workMinutes, shortBreakMinutes, longBreakMinutes, rounds, soundOn, voiceOn, autoStart })

  const durationMs = durationFor(phase, { workMinutes, shortBreakMinutes, longBreakMinutes })

  useEffect(() => {
    prepareAlerts()
  }, [])

  useEffect(() => {
    phaseRef.current = phase
    completedRef.current = completed
    runningRef.current = running
    settingsRef.current = { workMinutes, shortBreakMinutes, longBreakMinutes, rounds, soundOn, voiceOn, autoStart }
  }, [phase, completed, running, workMinutes, shortBreakMinutes, longBreakMinutes, rounds, soundOn, voiceOn, autoStart])

  useEffect(() => {
    if (!running) return
    document.title = `${formatClock(remainingMs)} · ${phaseLabel(phase)}`
  }, [phase, remainingMs, running])

  useEffect(() => {
    return () => {
      document.title = 'Focus Timer Online | Daily Coding Mate'
      void releaseWakeLock(wakeLockRef)
    }
  }, [])

  useEffect(() => {
    if (!running) {
      void releaseWakeLock(wakeLockRef)
      return
    }

    void requestWakeLock(wakeLockRef)

    const tick = () => {
      const left = Math.max(0, endsAtRef.current - Date.now())
      setRemainingMs(left)
      if (left === 0) void finishPhase()
    }

    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      void resumeAlerts()
      if (runningRef.current) void requestWakeLock(wakeLockRef)
      tick()
    }

    tick()
    const id = window.setInterval(tick, 200)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    window.addEventListener('pageshow', onVisible)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      window.removeEventListener('pageshow', onVisible)
    }
  }, [running])

  async function finishPhase() {
    if (finishingRef.current) return
    finishingRef.current = true
    setRunning(false)

    const currentPhase = phaseRef.current
    const settings = settingsRef.current
    const nextCompleted = currentPhase === 'work' ? completedRef.current + 1 : completedRef.current
    const nextPhase = nextPhaseAfter(currentPhase, nextCompleted, settings.rounds)
    const alertText = alertFor(currentPhase, nextPhase)

    setCompleted(nextCompleted)
    setPhase(nextPhase)
    setRemainingMs(durationFor(nextPhase, settings))
    setMessage(alertText)

    vibrateAlert()
    if (settings.soundOn) await playBeep()
    if (settings.voiceOn) await speakAlert(alertText)

    if (settings.autoStart) {
      endsAtRef.current = Date.now() + durationFor(nextPhase, settings)
      setRunning(true)
    }

    finishingRef.current = false
  }

  function start() {
    unlockAudio()
    endsAtRef.current = Date.now() + remainingMs
    setMessage('')
    setRunning(true)
  }

  function pause() {
    setRemainingMs(Math.max(0, endsAtRef.current - Date.now()))
    setRunning(false)
  }

  function reset() {
    setRunning(false)
    setPhase('work')
    setCompleted(0)
    setRemainingMs(workMinutes * 60_000)
    setMessage('')
    finishingRef.current = false
    document.title = 'Focus Timer Online | Daily Coding Mate'
  }

  function skip() {
    unlockAudio()
    setRunning(false)
    finishingRef.current = false
    void finishPhase()
  }

  const idle = !running && remainingMs === durationMs && completed === 0 && phase === 'work'

  return (
    <div>
      <div className={toolbarClass}>
        <label className={narrowFieldClass}>
          Focus
          <input
            className={`${inputClass} max-sm:text-base`}
            type="number"
            inputMode="numeric"
            min={1}
            max={90}
            value={workMinutes}
            disabled={running}
            onChange={(event) => {
              const next = clampMinutes(event.target.value, DEFAULTS.work)
              setWorkMinutes(next)
              if (!running && phase === 'work') setRemainingMs(next * 60_000)
            }}
          />
        </label>
        <label className={narrowFieldClass}>
          Rest
          <input
            className={`${inputClass} max-sm:text-base`}
            type="number"
            inputMode="numeric"
            min={1}
            max={60}
            value={shortBreakMinutes}
            disabled={running}
            onChange={(event) => {
              const next = clampMinutes(event.target.value, DEFAULTS.shortBreak)
              setShortBreakMinutes(next)
              if (!running && phase === 'shortBreak') setRemainingMs(next * 60_000)
            }}
          />
        </label>
        <label className={narrowFieldClass}>
          Long rest
          <input
            className={`${inputClass} max-sm:text-base`}
            type="number"
            inputMode="numeric"
            min={1}
            max={60}
            value={longBreakMinutes}
            disabled={running}
            onChange={(event) => {
              const next = clampMinutes(event.target.value, DEFAULTS.longBreak)
              setLongBreakMinutes(next)
              if (!running && phase === 'longBreak') setRemainingMs(next * 60_000)
            }}
          />
        </label>
        <label className={narrowFieldClass}>
          Rounds
          <input
            className={`${inputClass} max-sm:text-base`}
            type="number"
            inputMode="numeric"
            min={1}
            max={12}
            value={rounds}
            disabled={running}
            onChange={(event) => setRounds(clampCount(event.target.value, DEFAULTS.rounds))}
          />
        </label>
        <div className={actionsClass}>
          {running ? (
            <button type="button" className={primaryButtonClass} onClick={pause}>
              Pause
            </button>
          ) : (
            <button type="button" className={primaryButtonClass} onClick={start}>
              {remainingMs === durationMs ? 'Start' : 'Resume'}
            </button>
          )}
          <button type="button" className={buttonClass} onClick={skip} disabled={idle}>
            Skip
          </button>
          <button type="button" className={buttonClass} onClick={reset} disabled={idle && !message}>
            Reset
          </button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-x-4 gap-y-2">
        <label className={checkClass}>
          <input type="checkbox" checked={soundOn} onChange={(event) => setSoundOn(event.target.checked)} />
          Beep when time is up
        </label>
        <label className={checkClass}>
          <input type="checkbox" checked={voiceOn} onChange={(event) => setVoiceOn(event.target.checked)} />
          Say the alert out loud
        </label>
        <label className={checkClass}>
          <input type="checkbox" checked={autoStart} onChange={(event) => setAutoStart(event.target.checked)} />
          Start the next round automatically
        </label>
      </div>

      <p className="mb-4 text-sm text-muted">
        Focus, then rest. When a round ends, the timer beeps and can say “Time for rest” or “Time to focus”. Tap Start
        once so Mac and phones can play the sound. Keep this tab open, and turn the phone ringer on. Minutes are shown
        above. Nothing is uploaded.
      </p>

      {message ? (
        <p className={bannerOkClass} role="status">
          {message}
        </p>
      ) : null}

      <div className="mb-4 flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-line bg-panel px-4 py-8">
        <p className="text-sm font-medium tracking-wide text-muted uppercase">{phaseLabel(phase)}</p>
        <p className="font-mono text-5xl tracking-tight text-ink sm:text-6xl" aria-live="polite">
          {formatClock(remainingMs)}
        </p>
        <p className="text-sm text-muted">
          Round {Math.min(completed + (phase === 'work' ? 1 : 0), rounds)} of {rounds}
        </p>
      </div>
    </div>
  )
}

async function requestWakeLock(lockRef: { current: WakeLockSentinel | null }) {
  if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return
  try {
    lockRef.current = await navigator.wakeLock.request('screen')
  } catch {
    lockRef.current = null
  }
}

async function releaseWakeLock(lockRef: { current: WakeLockSentinel | null }) {
  const lock = lockRef.current
  lockRef.current = null
  if (!lock) return
  try {
    await lock.release()
  } catch {
    // The browser may already have released the lock.
  }
}

function durationFor(
  phase: Phase,
  settings: { workMinutes: number; shortBreakMinutes: number; longBreakMinutes: number },
): number {
  if (phase === 'shortBreak') return settings.shortBreakMinutes * 60_000
  if (phase === 'longBreak') return settings.longBreakMinutes * 60_000
  return settings.workMinutes * 60_000
}

function nextPhaseAfter(phase: Phase, completed: number, rounds: number): Phase {
  if (phase !== 'work') return 'work'
  return completed % rounds === 0 ? 'longBreak' : 'shortBreak'
}

function alertFor(finished: Phase, next: Phase): string {
  if (finished === 'work' && next === 'longBreak') return 'Time for a long rest.'
  if (finished === 'work') return 'Time for rest.'
  return 'Time to focus.'
}

function phaseLabel(phase: Phase): string {
  if (phase === 'shortBreak') return 'Rest'
  if (phase === 'longBreak') return 'Long rest'
  return 'Focus'
}

function formatClock(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function clampMinutes(value: string, fallback: number): number {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(90, Math.max(1, Math.round(parsed)))
}

function clampCount(value: string, fallback: number): number {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(12, Math.max(1, Math.round(parsed)))
}
