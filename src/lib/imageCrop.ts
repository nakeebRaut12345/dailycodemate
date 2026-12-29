export type CropRect = {
  x: number
  y: number
  w: number
  h: number
}

export type CropHandle = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

const MIN_SIZE = 0.04

export function defaultCrop(aspect: number | null, imageAspect: number): CropRect {
  if (!aspect || imageAspect <= 0) return { x: 0.08, y: 0.08, w: 0.84, h: 0.84 }

  const target = aspect / imageAspect
  if (target >= 1) {
    const w = 0.84
    const h = Math.min(0.84, w / target)
    return { x: (1 - w) / 2, y: (1 - h) / 2, w, h }
  }

  const h = 0.84
  const w = Math.min(0.84, h * target)
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h }
}

export function clampCrop(crop: CropRect): CropRect {
  const w = Math.min(1, Math.max(MIN_SIZE, crop.w))
  const h = Math.min(1, Math.max(MIN_SIZE, crop.h))
  return {
    x: Math.min(1 - w, Math.max(0, crop.x)),
    y: Math.min(1 - h, Math.max(0, crop.y)),
    w,
    h,
  }
}

export function moveCrop(crop: CropRect, dx: number, dy: number): CropRect {
  return clampCrop({ ...crop, x: crop.x + dx, y: crop.y + dy })
}

export function resizeCrop(
  crop: CropRect,
  handle: CropHandle,
  dx: number,
  dy: number,
  aspect: number | null,
  imageAspect: number,
): CropRect {
  if (handle === 'move') return moveCrop(crop, dx, dy)

  let { x, y, w, h } = crop
  if (handle.includes('w')) {
    x += dx
    w -= dx
  }
  if (handle.includes('e')) w += dx
  if (handle.includes('n')) {
    y += dy
    h -= dy
  }
  if (handle.includes('s')) h += dy

  if (w < MIN_SIZE) {
    if (handle.includes('w')) x = crop.x + crop.w - MIN_SIZE
    w = MIN_SIZE
  }
  if (h < MIN_SIZE) {
    if (handle.includes('n')) y = crop.y + crop.h - MIN_SIZE
    h = MIN_SIZE
  }

  if (aspect && imageAspect > 0) {
    const ratio = aspect / imageAspect
    if (handle === 'n' || handle === 's') {
      w = h * ratio
      x = crop.x + (crop.w - w) / 2
    } else {
      h = w / ratio
      if (handle.includes('n')) y = crop.y + crop.h - h
      else if (handle === 'e' || handle === 'w') y = crop.y + (crop.h - h) / 2
    }
  }

  return clampCrop({ x, y, w, h })
}

export function rotateCrop(crop: CropRect, clockwise: boolean): CropRect {
  if (clockwise) {
    return clampCrop({
      x: 1 - crop.y - crop.h,
      y: crop.x,
      w: crop.h,
      h: crop.w,
    })
  }
  return clampCrop({
    x: crop.y,
    y: 1 - crop.x - crop.w,
    w: crop.h,
    h: crop.w,
  })
}

export function flipCrop(crop: CropRect, horizontal: boolean): CropRect {
  if (horizontal) return clampCrop({ ...crop, x: 1 - crop.x - crop.w })
  return clampCrop({ ...crop, y: 1 - crop.y - crop.h })
}

export function normalizeRotation(degrees: number): number {
  return ((degrees % 360) + 360) % 360
}

export function rotatedSize(width: number, height: number, degrees: number) {
  const radians = (normalizeRotation(degrees) * Math.PI) / 180
  const cosine = Math.abs(Math.cos(radians))
  const sine = Math.abs(Math.sin(radians))
  return {
    w: Math.max(1, Math.round(width * cosine + height * sine)),
    h: Math.max(1, Math.round(width * sine + height * cosine)),
  }
}

export function drawRotatedImage(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  degrees: number,
  canvas: HTMLCanvasElement,
  flipH = false,
  flipV = false,
  brightness = 100,
) {
  const size = rotatedSize(sourceWidth, sourceHeight, degrees)
  canvas.width = size.w
  canvas.height = size.h
  const context = canvas.getContext('2d')
  if (!context) return size
  context.clearRect(0, 0, size.w, size.h)
  context.translate(size.w / 2, size.h / 2)
  context.scale(flipH ? -1 : 1, flipV ? -1 : 1)
  context.rotate((degrees * Math.PI) / 180)
  context.filter = brightness === 100 ? 'none' : `brightness(${brightness}%)`
  context.drawImage(source, -sourceWidth / 2, -sourceHeight / 2, sourceWidth, sourceHeight)
  context.filter = 'none'
  return size
}

export function cropPixels(crop: CropRect, width: number, height: number) {
  const x = Math.round(crop.x * width)
  const y = Math.round(crop.y * height)
  const w = Math.max(1, Math.round(crop.w * width))
  const h = Math.max(1, Math.round(crop.h * height))
  return {
    x: Math.min(x, width - 1),
    y: Math.min(y, height - 1),
    w: Math.min(w, width - x),
    h: Math.min(h, height - y),
  }
}

export function downloadName(original: string, extension: string): string {
  const base = original.replace(/\.[^.]+$/, '').trim() || 'image'
  return `${base}-crop.${extension}`
}

export function clampSize(value: number): number {
  if (!Number.isFinite(value)) return 1
  return Math.min(8000, Math.max(1, Math.round(value)))
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
