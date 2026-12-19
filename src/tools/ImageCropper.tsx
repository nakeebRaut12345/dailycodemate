import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import {
  clampSize,
  cropPixels,
  defaultCrop,
  downloadName,
  formatBytes,
  resizeCrop,
  type CropHandle,
  type CropRect,
} from '../lib/imageCrop'
import {
  actionsClass,
  bannerErrorClass,
  buttonClass,
  checkClass,
  fieldClass,
  inputClass,
  narrowFieldClass,
  primaryButtonClass,
  toolbarClass,
} from '../ui'

const aspects = [
  ['free', 'Free'],
  ['1', 'Square 1:1'],
  ['1.333', '4:3'],
  ['1.778', '16:9'],
] as const

const formats = [
  ['image/png', 'PNG', 'png'],
  ['image/jpeg', 'JPEG', 'jpg'],
  ['image/webp', 'WebP', 'webp'],
] as const

const handles: { id: CropHandle; className: string }[] = [
  { id: 'nw', className: 'top-0 left-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize' },
  { id: 'n', className: 'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize' },
  { id: 'ne', className: 'top-0 right-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize' },
  { id: 'e', className: 'top-1/2 right-0 translate-x-1/2 -translate-y-1/2 cursor-ew-resize' },
  { id: 'se', className: 'right-0 bottom-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize' },
  { id: 's', className: 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 cursor-ns-resize' },
  { id: 'sw', className: 'bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize' },
  { id: 'w', className: 'top-1/2 left-0 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize' },
]

type AspectId = (typeof aspects)[number][0]
type FormatId = (typeof formats)[number][0]

export function ImageCropper() {
  const fileRef = useRef<HTMLInputElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const previewRef = useRef<HTMLCanvasElement>(null)
  const dragRef = useRef<{ handle: CropHandle; x: number; y: number; crop: CropRect } | null>(null)
  const [src, setSrc] = useState('')
  const [fileName, setFileName] = useState('image')
  const [natural, setNatural] = useState({ w: 0, h: 0 })
  const [crop, setCrop] = useState<CropRect>({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 })
  const [aspectId, setAspectId] = useState<AspectId>('free')
  const [outWidth, setOutWidth] = useState(0)
  const [outHeight, setOutHeight] = useState(0)
  const [lockSize, setLockSize] = useState(true)
  const [sizeTouched, setSizeTouched] = useState(false)
  const [format, setFormat] = useState<FormatId>('image/jpeg')
  const [quality, setQuality] = useState(0.82)
  const [outputBytes, setOutputBytes] = useState(0)
  const [originalBytes, setOriginalBytes] = useState(0)
  const [error, setError] = useState('')

  const aspect = aspectId === 'free' ? null : Number(aspectId)
  const imageAspect = natural.h > 0 ? natural.w / natural.h : 1
  const pixels = natural.w > 0 ? cropPixels(crop, natural.w, natural.h) : null
  const outputWidth = sizeTouched ? outWidth : (pixels?.w ?? 0)
  const outputHeight = sizeTouched ? outHeight : (pixels?.h ?? 0)
  const formatMeta = formats.find(([value]) => value === format) ?? formats[1]
  const canCompress = format !== 'image/png'

  useEffect(() => {
    return () => {
      if (src) URL.revokeObjectURL(src)
    }
  }, [src])

  useEffect(() => {
    const image = imageRef.current
    const canvas = previewRef.current
    if (!image || !canvas || !pixels || !image.complete || outputWidth < 1 || outputHeight < 1) return

    canvas.width = outputWidth
    canvas.height = outputHeight
    const context = canvas.getContext('2d')
    if (!context) return
    if (format === 'image/jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, outputWidth, outputHeight)
    }
    context.drawImage(image, pixels.x, pixels.y, pixels.w, pixels.h, 0, 0, outputWidth, outputHeight)

    let cancelled = false
    canvas.toBlob(
      (blob) => {
        if (!cancelled) setOutputBytes(blob?.size ?? 0)
      },
      format,
      canCompress ? quality : undefined,
    )
    return () => {
      cancelled = true
    }
  }, [crop, pixels, src, outputWidth, outputHeight, format, quality, canCompress])

  function chooseFile(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file such as PNG, JPEG, or WebP.')
      return
    }
    if (src) URL.revokeObjectURL(src)
    setError('')
    setFileName(file.name)
    setSrc(URL.createObjectURL(file))
    setNatural({ w: 0, h: 0 })
    setSizeTouched(false)
    setOutputBytes(0)
    setOriginalBytes(file.size)
  }

  function onImageLoad() {
    const image = imageRef.current
    if (!image) return
    const nextAspect = image.naturalWidth / image.naturalHeight
    setNatural({ w: image.naturalWidth, h: image.naturalHeight })
    setCrop(defaultCrop(aspect, nextAspect))
    setSizeTouched(false)
  }

  function changeAspect(next: AspectId) {
    setAspectId(next)
    setCrop(defaultCrop(next === 'free' ? null : Number(next), imageAspect))
    setSizeTouched(false)
  }

  function changeWidth(value: string) {
    const width = clampSize(Number(value))
    setSizeTouched(true)
    setOutWidth(width)
    setOutHeight(lockSize && pixels ? clampSize((width * pixels.h) / pixels.w) : outputHeight)
  }

  function changeHeight(value: string) {
    const height = clampSize(Number(value))
    setSizeTouched(true)
    setOutHeight(height)
    setOutWidth(lockSize && pixels ? clampSize((height * pixels.w) / pixels.h) : outputWidth)
  }

  function pointOnImage(event: ReactPointerEvent) {
    const stage = stageRef.current
    if (!stage) return null
    const box = stage.getBoundingClientRect()
    if (box.width === 0 || box.height === 0) return null
    return {
      x: (event.clientX - box.left) / box.width,
      y: (event.clientY - box.top) / box.height,
    }
  }

  function startDrag(event: ReactPointerEvent, handle: CropHandle) {
    const point = pointOnImage(event)
    if (!point) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { handle, x: point.x, y: point.y, crop }
  }

  function onDrag(event: ReactPointerEvent) {
    const drag = dragRef.current
    const point = pointOnImage(event)
    if (!drag || !point) return
    setCrop(resizeCrop(drag.crop, drag.handle, point.x - drag.x, point.y - drag.y, aspect, imageAspect))
  }

  function endDrag() {
    dragRef.current = null
  }

  function download() {
    const canvas = previewRef.current
    if (!canvas || !pixels) return
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError('Could not create the image file.')
          return
        }
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = downloadName(fileName, formatMeta[2])
        document.body.appendChild(link)
        link.click()
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      },
      format,
      canCompress ? quality : undefined,
    )
  }

  function clear() {
    if (src) URL.revokeObjectURL(src)
    setSrc('')
    setFileName('image')
    setNatural({ w: 0, h: 0 })
    setCrop({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 })
    setAspectId('free')
    setOutWidth(0)
    setOutHeight(0)
    setLockSize(true)
    setSizeTouched(false)
    setFormat('image/jpeg')
    setQuality(0.82)
    setOutputBytes(0)
    setOriginalBytes(0)
    setError('')
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div>
      <div className={toolbarClass}>
        <label className={fieldClass}>
          Aspect ratio
          <select
            className={inputClass}
            value={aspectId}
            onChange={(event) => changeAspect(event.target.value as AspectId)}
            disabled={!src}
          >
            {aspects.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className={`${actionsClass} sm:ml-auto`}>
          <button type="button" className={primaryButtonClass} onClick={() => fileRef.current?.click()}>
            Choose image
          </button>
          <button type="button" className={buttonClass} onClick={download} disabled={!pixels}>
            Download image
          </button>
          <button type="button" className={buttonClass} onClick={clear} disabled={!src && !error}>
            Clear
          </button>
        </div>
      </div>

      <input
        ref={fileRef}
        className="sr-only"
        type="file"
        accept="image/*"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => chooseFile(event.target.files?.[0])}
      />

      <p className="mb-4 text-sm text-muted">
        Crop, resize, and compress the image in this browser. Nothing is sent to a server.
      </p>

      {error ? (
        <p className={bannerErrorClass} role="alert">
          {error}
        </p>
      ) : null}

      {!src ? (
        <button
          type="button"
          className="flex min-h-56 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-panel px-4 py-10 text-center text-muted outline-none hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          onClick={() => fileRef.current?.click()}
        >
          <span className="text-base font-medium text-ink">Choose an image to crop</span>
          <span className="text-sm">PNG, JPEG, WebP, or GIF</span>
        </button>
      ) : (
        <>
          <div className={`${toolbarClass} rounded-xl border border-line bg-panel p-3`}>
            <label className={narrowFieldClass}>
              Width
              <input
                className={inputClass}
                type="number"
                min={1}
                max={8000}
                value={outputWidth || ''}
                onChange={(event) => changeWidth(event.target.value)}
              />
            </label>
            <label className={narrowFieldClass}>
              Height
              <input
                className={inputClass}
                type="number"
                min={1}
                max={8000}
                value={outputHeight || ''}
                onChange={(event) => changeHeight(event.target.value)}
              />
            </label>
            <label className={checkClass}>
              <input type="checkbox" checked={lockSize} onChange={(event) => setLockSize(event.target.checked)} />
              Keep proportions
            </label>
            <label className={fieldClass}>
              Format
              <select
                className={inputClass}
                value={format}
                onChange={(event) => setFormat(event.target.value as FormatId)}
              >
                {formats.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className={fieldClass}>
              Quality {Math.round(quality * 100)}%
              <input
                className="h-11 w-full accent-accent sm:h-9"
                type="range"
                min={0.1}
                max={1}
                step={0.01}
                value={quality}
                disabled={!canCompress}
                onChange={(event) => setQuality(Number(event.target.value))}
              />
            </label>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(220px,0.8fr)]">
            <div className="rounded-xl border border-line bg-panel p-3">
              <div
                ref={stageRef}
                className="relative mx-auto max-h-[70vh] w-fit max-w-full touch-none select-none"
                onPointerMove={onDrag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              >
                <img
                  ref={imageRef}
                  src={src}
                  alt="Image to crop"
                  className="block max-h-[70vh] max-w-full"
                  onLoad={onImageLoad}
                />
                <div
                  className="absolute cursor-move border-2 border-accent bg-accent/10"
                  style={{
                    left: `${crop.x * 100}%`,
                    top: `${crop.y * 100}%`,
                    width: `${crop.w * 100}%`,
                    height: `${crop.h * 100}%`,
                  }}
                  onPointerDown={(event) => startDrag(event, 'move')}
                >
                  {handles.map((handle) => (
                    <span
                      key={handle.id}
                      className={`absolute size-3.5 rounded-full border-2 border-accent bg-panel ${handle.className}`}
                      onPointerDown={(event) => {
                        event.stopPropagation()
                        startDrag(event, handle.id)
                      }}
                    />
                  ))}
                </div>
              </div>
              {pixels ? (
                <p className="mt-3 text-sm text-muted">
                  Original {natural.w} × {natural.h} px
                  {originalBytes > 0 ? ` · ${formatBytes(originalBytes)}` : ''}
                  {` · crop ${pixels.w} × ${pixels.h} px`}
                </p>
              ) : null}
            </div>

            <div className="rounded-xl border border-line bg-panel p-3">
              <p className="mb-2 text-[13px] text-muted">Preview</p>
              <canvas ref={previewRef} className="max-h-72 max-w-full rounded-lg bg-code" aria-label="Cropped preview" />
              {outputWidth > 0 && outputHeight > 0 ? (
                <p className="mt-3 text-sm text-muted">
                  Original {natural.w} × {natural.h} px
                  {originalBytes > 0 ? ` · ${formatBytes(originalBytes)}` : ''}
                  <br />
                  Output {outputWidth} × {outputHeight} px
                  {outputBytes > 0 ? ` · ${formatBytes(outputBytes)}` : ''}
                </p>
              ) : null}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
