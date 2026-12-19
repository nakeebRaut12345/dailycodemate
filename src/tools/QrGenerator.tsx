import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { bannerErrorClass, buttonClass, fieldClass, inputClass, primaryButtonClass, toolbarClass } from '../ui'

const levels = [
  ['L', 'Low'],
  ['M', 'Medium'],
  ['Q', 'Quartile'],
  ['H', 'High'],
] as const

type Level = (typeof levels)[number][0]

export function QrGenerator() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [text, setText] = useState('')
  const [level, setLevel] = useState<Level>('M')
  const [size, setSize] = useState(256)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const value = text.trim()
    if (!value) {
      const context = canvas.getContext('2d')
      context?.clearRect(0, 0, canvas.width, canvas.height)
      setReady(false)
      setError('')
      return
    }

    let cancelled = false
    QRCode.toCanvas(canvas, value, {
      width: size,
      margin: 2,
      errorCorrectionLevel: level,
      color: { dark: '#1c1915', light: '#ffffff' },
    })
      .then(() => {
        if (cancelled) return
        setReady(true)
        setError('')
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setReady(false)
        setError(reason instanceof Error ? reason.message : 'Could not create this QR code.')
      })

    return () => {
      cancelled = true
    }
  }, [text, level, size])

  function download() {
    const canvas = canvasRef.current
    if (!canvas || !ready) return
    canvas.toBlob((blob) => {
      if (!blob) {
        setError('Could not create the image file.')
        return
      }
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'qrcode.png'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }

  return (
    <div>
      <div className={toolbarClass}>
        <label className={fieldClass}>
          Error correction
          <select className={inputClass} value={level} onChange={(event) => setLevel(event.target.value as Level)}>
            {levels.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className={fieldClass}>
          Size
          <select className={inputClass} value={size} onChange={(event) => setSize(Number(event.target.value))}>
            <option value={192}>192 px</option>
            <option value={256}>256 px</option>
            <option value={384}>384 px</option>
          </select>
        </label>
        <button
          type="button"
          className={`${buttonClass} sm:ml-auto`}
          onClick={() => setText('')}
          disabled={!text}
        >
          Clear
        </button>
      </div>

      <p className="mb-4 text-sm text-muted">The QR code is created in this browser. Nothing is sent to a server.</p>

      <label className="mb-4 flex flex-col gap-2">
        <span className="text-[13px] text-muted">Text or URL</span>
        <textarea
          className="min-h-28 w-full max-w-full resize-y rounded-xl border border-line bg-code p-3.5 font-mono text-[13.5px] leading-relaxed wrap-anywhere text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          value={text}
          onChange={(event) => setText(event.target.value)}
          spellCheck={false}
          placeholder="https://example.com"
          aria-label="Text or URL for the QR code"
        />
      </label>

      {error ? (
        <p className={bannerErrorClass} role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex min-h-48 flex-col items-center justify-center gap-4 rounded-xl border border-line bg-panel p-4">
        {ready ? (
          <button type="button" className={primaryButtonClass} onClick={download}>
            Download image
          </button>
        ) : (
          <p className="text-sm text-muted">Enter text to generate a QR code.</p>
        )}
        <canvas
          ref={canvasRef}
          className={`max-w-full ${ready ? '' : 'hidden'}`}
          aria-label="Generated QR code"
        />
      </div>
    </div>
  )
}
