import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import {
  clampSize,
  cropPixels,
  defaultCrop,
  downloadName,
  drawRotatedImage,
  flipCrop,
  formatBytes,
  resizeCrop,
  rotateCrop,
  rotatedSize,
  type CropHandle,
  type CropRect,
} from '../lib/imageCrop'
import {
  defaultPerspective,
  flipQuad,
  moveCorner,
  moveQuad,
  perspectivePixels,
  rotateQuad,
  warpPerspective,
  type CornerId,
  type PerspectiveQuad,
} from '../lib/perspectiveCrop'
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

const modes = [
  ['rect', 'Rectangle'],
  ['perspective', 'Perspective'],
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

const corners: CornerId[] = ['nw', 'ne', 'se', 'sw']
const cornerLabels: Record<CornerId, string> = {
  nw: 'Top left',
  ne: 'Top right',
  se: 'Bottom right',
  sw: 'Bottom left',
}
const PREVIEW_DRAG_MAX = 720

type AspectId = (typeof aspects)[number][0]
type FormatId = (typeof formats)[number][0]
type CropMode = (typeof modes)[number][0]
type DragState =
  | { kind: 'rect'; handle: CropHandle; x: number; y: number; crop: CropRect }
  | { kind: 'corner'; corner: CornerId }
  | { kind: 'quad'; x: number; y: number; quad: PerspectiveQuad }

export function ImageCropper() {
  const fileRef = useRef<HTMLInputElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const viewRef = useRef<HTMLCanvasElement>(null)
  const previewRef = useRef<HTMLCanvasElement>(null)
  const sourceRef = useRef<ImageData | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const [src, setSrc] = useState('')
  const [fileName, setFileName] = useState('image')
  const [natural, setNatural] = useState({ w: 0, h: 0 })
  const [originalSize, setOriginalSize] = useState({ w: 0, h: 0 })
  const [imageReady, setImageReady] = useState(false)
  const [turns, setTurns] = useState(0)
  const [fineAngle, setFineAngle] = useState(0)
  const [flipH, setFlipH] = useState(false)
  const [flipV, setFlipV] = useState(false)
  const [mode, setMode] = useState<CropMode>('rect')
  const [crop, setCrop] = useState<CropRect>({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 })
  const [quad, setQuad] = useState<PerspectiveQuad>(defaultPerspective())
  const [aspectId, setAspectId] = useState<AspectId>('free')
  const [outWidth, setOutWidth] = useState(0)
  const [outHeight, setOutHeight] = useState(0)
  const [lockSize, setLockSize] = useState(true)
  const [sizeTouched, setSizeTouched] = useState(false)
  const [format, setFormat] = useState<FormatId>('image/jpeg')
  const [quality, setQuality] = useState(0.82)
  const [brightness, setBrightness] = useState(100)
  const [outputBytes, setOutputBytes] = useState(0)
  const [originalBytes, setOriginalBytes] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  const rotation = turns * 90 + fineAngle
  const aspect = aspectId === 'free' ? null : Number(aspectId)
  const imageAspect = natural.h > 0 ? natural.w / natural.h : 1
  const rectPixels = natural.w > 0 ? cropPixels(crop, natural.w, natural.h) : null
  const pixels =
    natural.w > 0
      ? mode === 'perspective'
        ? perspectivePixels(quad, natural.w, natural.h, aspect)
        : rectPixels
      : null
  const outputWidth = sizeTouched ? outWidth : (pixels?.w ?? 0)
  const outputHeight = sizeTouched ? outHeight : (pixels?.h ?? 0)
  const formatMeta = formats.find(([value]) => value === format) ?? formats[1]
  const canCompress = format !== 'image/png'
  const ready = Boolean(pixels && outputWidth > 0 && outputHeight > 0)

  useEffect(() => {
    return () => {
      if (src) URL.revokeObjectURL(src)
    }
  }, [src])

  useEffect(() => {
    const image = imageRef.current
    const view = viewRef.current
    if (!imageReady || !image || !view || !image.complete || image.naturalWidth === 0) return
    const size = drawRotatedImage(
      image,
      image.naturalWidth,
      image.naturalHeight,
      rotation,
      view,
      flipH,
      flipV,
      brightness,
    )
    setNatural({ w: size.w, h: size.h })
    sourceRef.current = readSource(view)
  }, [imageReady, rotation, flipH, flipV, src, brightness])

  useEffect(() => {
    const view = viewRef.current
    const canvas = previewRef.current
    if (!imageReady || !view || !canvas || !pixels || view.width < 1 || outputWidth < 1 || outputHeight < 1) return

    const warpWidth = dragging ? Math.min(outputWidth, PREVIEW_DRAG_MAX) : outputWidth
    const warpHeight = dragging
      ? Math.max(1, Math.round((warpWidth * outputHeight) / outputWidth))
      : outputHeight

    canvas.width = outputWidth
    canvas.height = outputHeight
    const context = canvas.getContext('2d')
    if (!context) return
    if (format === 'image/jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, outputWidth, outputHeight)
    }

    if (mode === 'perspective') {
      const source = sourceRef.current
      if (!source) return
      const warped = warpPerspective(source, quad, warpWidth, warpHeight)
      if (!warped) {
        setError('Could not straighten that selection. Move the corners so they form a simple shape.')
        return
      }
      setError('')
      const warpedCanvas = document.createElement('canvas')
      warpedCanvas.width = warped.width
      warpedCanvas.height = warped.height
      const warpedContext = warpedCanvas.getContext('2d')
      if (!warpedContext) return
      warpedContext.putImageData(warped, 0, 0)
      context.drawImage(warpedCanvas, 0, 0, outputWidth, outputHeight)
    } else if (rectPixels) {
      context.drawImage(
        view,
        rectPixels.x,
        rectPixels.y,
        rectPixels.w,
        rectPixels.h,
        0,
        0,
        outputWidth,
        outputHeight,
      )
    }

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
  }, [
    crop,
    quad,
    pixels,
    rectPixels,
    src,
    outputWidth,
    outputHeight,
    format,
    quality,
    canCompress,
    mode,
    dragging,
    rotation,
    flipH,
    flipV,
    brightness,
    natural,
    imageReady,
  ])

  function chooseFile(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file such as PNG, JPEG, or WebP.')
      return
    }
    if (src) URL.revokeObjectURL(src)
    sourceRef.current = null
    setError('')
    setFileName(file.name)
    setSrc(URL.createObjectURL(file))
    setNatural({ w: 0, h: 0 })
    setOriginalSize({ w: 0, h: 0 })
    setImageReady(false)
    setTurns(0)
    setFineAngle(0)
    setFlipH(false)
    setFlipV(false)
    setSizeTouched(false)
    setBrightness(100)
    setOutputBytes(0)
    setOriginalBytes(file.size)
  }

  function onImageLoad() {
    const image = imageRef.current
    if (!image) return
    const nextAspect = image.naturalWidth / image.naturalHeight
    const nextCrop = defaultCrop(aspect, nextAspect)
    setImageReady(true)
    setOriginalSize({ w: image.naturalWidth, h: image.naturalHeight })
    setNatural({ w: image.naturalWidth, h: image.naturalHeight })
    setCrop(nextCrop)
    setQuad(defaultPerspective(nextCrop))
    setSizeTouched(false)
  }

  function resetEdits() {
    if (!imageReady || originalSize.w < 1 || originalSize.h < 1) return
    const nextCrop = defaultCrop(null, originalSize.w / originalSize.h)
    setTurns(0)
    setFineAngle(0)
    setFlipH(false)
    setFlipV(false)
    setMode('rect')
    setAspectId('free')
    setCrop(nextCrop)
    setQuad(defaultPerspective(nextCrop))
    setOutWidth(0)
    setOutHeight(0)
    setLockSize(true)
    setSizeTouched(false)
    setFormat('image/jpeg')
    setQuality(0.82)
    setBrightness(100)
    setError('')
  }

  function flipBy(horizontal: boolean) {
    if (!imageReady) return
    if (horizontal) setFlipH((current) => !current)
    else setFlipV((current) => !current)
    setCrop((current) => flipCrop(current, horizontal))
    setQuad((current) => flipQuad(current, horizontal))
    setSizeTouched(false)
  }

  function rotateBy(clockwise: boolean) {
    const image = imageRef.current
    if (!image || !imageReady) return
    const nextTurns = (turns + (clockwise ? 1 : 3)) % 4
    const nextSize = rotatedSize(image.naturalWidth, image.naturalHeight, nextTurns * 90 + fineAngle)
    const nextAspect = nextSize.h > 0 ? nextSize.w / nextSize.h : 1
    setTurns(nextTurns)
    if (aspect) {
      const nextCrop = defaultCrop(aspect, nextAspect)
      setCrop(nextCrop)
      setQuad(defaultPerspective(nextCrop))
    } else {
      setCrop((current) => rotateCrop(current, clockwise))
      setQuad((current) => rotateQuad(current, clockwise))
    }
    setSizeTouched(false)
  }

  function changeMode(next: CropMode) {
    setMode(next)
    if (next === 'perspective') setQuad(defaultPerspective(crop))
    setSizeTouched(false)
  }

  function changeAspect(next: AspectId) {
    setAspectId(next)
    const nextCrop = defaultCrop(next === 'free' ? null : Number(next), imageAspect)
    setCrop(nextCrop)
    if (mode === 'perspective') setQuad(defaultPerspective(nextCrop))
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

  function startRectDrag(event: ReactPointerEvent, handle: CropHandle) {
    const point = pointOnImage(event)
    if (!point) return
    event.preventDefault()
    dragRef.current = { kind: 'rect', handle, x: point.x, y: point.y, crop }
    setDragging(true)
    capturePointer(event)
  }

  function startCornerDrag(event: ReactPointerEvent, corner: CornerId) {
    event.preventDefault()
    event.stopPropagation()
    dragRef.current = { kind: 'corner', corner }
    setDragging(true)
    capturePointer(event)
  }

  function startQuadDrag(event: ReactPointerEvent) {
    const point = pointOnImage(event)
    if (!point) return
    event.preventDefault()
    dragRef.current = { kind: 'quad', x: point.x, y: point.y, quad }
    setDragging(true)
    capturePointer(event)
  }

  function onDrag(event: ReactPointerEvent) {
    const drag = dragRef.current
    const point = pointOnImage(event)
    if (!drag || !point) return
    if (drag.kind === 'rect') {
      setCrop(resizeCrop(drag.crop, drag.handle, point.x - drag.x, point.y - drag.y, aspect, imageAspect))
      return
    }
    if (drag.kind === 'corner') {
      setQuad((current) => moveCorner(current, drag.corner, point))
      return
    }
    setQuad(moveQuad(drag.quad, point.x - drag.x, point.y - drag.y))
  }

  function endDrag() {
    dragRef.current = null
    setDragging(false)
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
    sourceRef.current = null
    setSrc('')
    setFileName('image')
    setNatural({ w: 0, h: 0 })
    setOriginalSize({ w: 0, h: 0 })
    setImageReady(false)
    setTurns(0)
    setFineAngle(0)
    setFlipH(false)
    setFlipV(false)
    setMode('rect')
    setCrop({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 })
    setQuad(defaultPerspective())
    setAspectId('free')
    setOutWidth(0)
    setOutHeight(0)
    setLockSize(true)
    setSizeTouched(false)
    setFormat('image/jpeg')
    setQuality(0.82)
    setBrightness(100)
    setOutputBytes(0)
    setOriginalBytes(0)
    setDragging(false)
    setError('')
    if (fileRef.current) fileRef.current.value = ''
  }

  const quadPath = `${quad.nw.x * 100},${quad.nw.y * 100} ${quad.ne.x * 100},${quad.ne.y * 100} ${quad.se.x * 100},${quad.se.y * 100} ${quad.sw.x * 100},${quad.sw.y * 100}`

  return (
    <div>
      <div className={toolbarClass}>
        <div
          className="flex w-full rounded-lg border border-line bg-panel p-1 sm:w-auto"
          role="tablist"
          aria-label="Crop mode"
        >
          {modes.map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              disabled={!src}
              className={`h-11 flex-1 cursor-pointer rounded-md px-3 text-sm disabled:cursor-not-allowed disabled:opacity-50 sm:h-8 sm:flex-none ${
                mode === value ? 'bg-accent text-accent-fg' : 'text-ink'
              }`}
              onClick={() => changeMode(value)}
            >
              {label}
            </button>
          ))}
        </div>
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
          <button type="button" className={buttonClass} onClick={download} disabled={!ready || dragging}>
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
        {mode === 'perspective'
          ? 'Drag the four corners to match a tilted photo or document. The preview is straightened in this browser.'
          : 'Crop, rotate, resize, brighten, and compress the image in this browser. Nothing is sent to a server.'}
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
          <img
            ref={imageRef}
            src={src}
            alt=""
            className="hidden"
            onLoad={onImageLoad}
          />
          <div className={`${toolbarClass} rounded-xl border border-line bg-panel p-3`}>
            <div className="flex shrink-0 flex-col gap-1.5">
              <span className="text-[13px] text-muted">Rotate</span>
              <div className="inline-flex w-fit overflow-hidden rounded-lg border border-line bg-panel">
                <TransformButton label="Rotate left" onClick={() => rotateBy(false)}>
                  <RotateIcon clockwise={false} />
                </TransformButton>
                <TransformButton label="Rotate right" onClick={() => rotateBy(true)}>
                  <RotateIcon clockwise />
                </TransformButton>
                <TransformButton label="Flip vertical" pressed={flipV} onClick={() => flipBy(false)}>
                  <FlipIcon vertical />
                </TransformButton>
                <TransformButton label="Flip horizontal" pressed={flipH} onClick={() => flipBy(true)} last>
                  <FlipIcon vertical={false} />
                </TransformButton>
              </div>
            </div>
            <label className={fieldClass}>
              Angle {fineAngle}°
              <input
                className="h-11 w-full accent-accent sm:h-9"
                type="range"
                min={-45}
                max={45}
                step={1}
                value={fineAngle}
                onChange={(event) => {
                  setFineAngle(Number(event.target.value))
                  setSizeTouched(false)
                }}
              />
            </label>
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
              Brightness {brightness}%
              <input
                className="h-11 w-full accent-accent sm:h-9"
                type="range"
                min={0}
                max={200}
                step={1}
                value={brightness}
                onChange={(event) => setBrightness(Number(event.target.value))}
              />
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
            <button
              type="button"
              className={`${buttonClass} sm:ml-auto`}
              onClick={resetEdits}
              disabled={!imageReady}
            >
              Reset
            </button>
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
                <canvas
                  ref={viewRef}
                  className="block max-h-[70vh] max-w-full"
                  aria-label="Image to crop"
                />
                {mode === 'perspective' ? (
                  <>
                    <svg
                      className="pointer-events-none absolute inset-0 h-full w-full"
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        d={`M0 0 H100 V100 H0 Z M ${quad.nw.x * 100} ${quad.nw.y * 100} L ${quad.ne.x * 100} ${quad.ne.y * 100} L ${quad.se.x * 100} ${quad.se.y * 100} L ${quad.sw.x * 100} ${quad.sw.y * 100} Z`}
                        fill="rgb(28 25 21 / 0.45)"
                        fillRule="evenodd"
                      />
                      <polygon
                        points={quadPath}
                        fill="rgb(15 110 100 / 0.12)"
                        stroke="var(--accent)"
                        strokeWidth="0.6"
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                    <div
                      className="absolute inset-0 cursor-move"
                      style={{
                        clipPath: `polygon(${quad.nw.x * 100}% ${quad.nw.y * 100}%, ${quad.ne.x * 100}% ${quad.ne.y * 100}%, ${quad.se.x * 100}% ${quad.se.y * 100}%, ${quad.sw.x * 100}% ${quad.sw.y * 100}%)`,
                      }}
                      onPointerDown={startQuadDrag}
                      aria-label="Move perspective selection"
                    />
                    {corners.map((corner) => (
                      <span
                        key={corner}
                        role="button"
                        tabIndex={0}
                        aria-label={`${cornerLabels[corner]} corner`}
                        className="absolute size-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-accent bg-panel"
                        style={{ left: `${quad[corner].x * 100}%`, top: `${quad[corner].y * 100}%` }}
                        onPointerDown={(event) => startCornerDrag(event, corner)}
                      />
                    ))}
                  </>
                ) : (
                  <div
                    className="absolute cursor-move border-2 border-accent bg-accent/10"
                    style={{
                      left: `${crop.x * 100}%`,
                      top: `${crop.y * 100}%`,
                      width: `${crop.w * 100}%`,
                      height: `${crop.h * 100}%`,
                    }}
                    onPointerDown={(event) => startRectDrag(event, 'move')}
                  >
                    {handles.map((handle) => (
                      <span
                        key={handle.id}
                        className={`absolute size-3.5 rounded-full border-2 border-accent bg-panel ${handle.className}`}
                        onPointerDown={(event) => {
                          event.stopPropagation()
                          startRectDrag(event, handle.id)
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
              {pixels ? (
                <p className="mt-3 text-sm text-muted">
                  Original {natural.w} × {natural.h} px
                  {originalBytes > 0 ? ` · ${formatBytes(originalBytes)}` : ''}
                  {` · ${mode === 'perspective' ? 'straightened' : 'crop'} ${pixels.w} × ${pixels.h} px`}
                  {rotation !== 0 ? ` · rotated ${rotation}°` : ''}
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

function TransformButton({
  label,
  onClick,
  pressed,
  last = false,
  children,
}: {
  label: string
  onClick: () => void
  pressed?: boolean
  last?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={`grid size-11 cursor-pointer place-items-center text-ink outline-none hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent sm:size-9 ${
        last ? '' : 'border-r border-line'
      } ${pressed ? 'bg-accent-soft text-accent' : ''}`}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

function RotateIcon({ clockwise }: { clockwise: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      {clockwise ? (
        <>
          <path d="M20 12a8 8 0 1 1-2.3-5.6" strokeLinecap="round" />
          <path d="M20 4.8V10h-5.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M4 12a8 8 0 1 0 2.3-5.6" strokeLinecap="round" />
          <path d="M4 4.8V10h5.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  )
}

function FlipIcon({ vertical }: { vertical: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      {vertical ? (
        <>
          <path d="M4 12h16" strokeLinecap="round" />
          <path d="M8 8.5 12 4.5 16 8.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8 15.5 12 19.5 16 15.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M12 4v16" strokeLinecap="round" />
          <path d="M8.5 8 4.5 12 8.5 16" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15.5 8 19.5 12 15.5 16" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  )
}

function capturePointer(event: ReactPointerEvent) {
  try {
    event.currentTarget.setPointerCapture(event.pointerId)
  } catch {
    // Some environments reject capture for synthetic or already-released pointers.
  }
}

function readSource(canvas: HTMLCanvasElement): ImageData | null {
  const context = canvas.getContext('2d')
  if (!context || canvas.width < 1 || canvas.height < 1) return null
  return context.getImageData(0, 0, canvas.width, canvas.height)
}
