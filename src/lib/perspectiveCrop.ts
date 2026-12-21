import type { CropRect } from './imageCrop'

export type Point = {
  x: number
  y: number
}

export type PerspectiveQuad = {
  nw: Point
  ne: Point
  se: Point
  sw: Point
}

export type CornerId = keyof PerspectiveQuad

const MIN_AREA = 0.002
const CORNERS: CornerId[] = ['nw', 'ne', 'se', 'sw']

export function defaultPerspective(crop?: CropRect): PerspectiveQuad {
  const rect = crop ?? { x: 0.08, y: 0.08, w: 0.84, h: 0.84 }
  return {
    nw: { x: rect.x, y: rect.y },
    ne: { x: rect.x + rect.w, y: rect.y },
    se: { x: rect.x + rect.w, y: rect.y + rect.h },
    sw: { x: rect.x, y: rect.y + rect.h },
  }
}

export function clampPoint(point: Point): Point {
  return {
    x: Math.min(1, Math.max(0, point.x)),
    y: Math.min(1, Math.max(0, point.y)),
  }
}

export function quadPoints(quad: PerspectiveQuad): Point[] {
  return CORNERS.map((id) => quad[id])
}

export function isValidQuad(quad: PerspectiveQuad): boolean {
  const pts = quadPoints(quad)
  let sign = 0
  for (let i = 0; i < 4; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % 4]
    const c = pts[(i + 2) % 4]
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)
    if (Math.abs(cross) < 1e-6) return false
    const next = Math.sign(cross)
    if (sign === 0) sign = next
    else if (next !== sign) return false
  }
  return quadArea(quad) >= MIN_AREA
}

export function moveCorner(quad: PerspectiveQuad, corner: CornerId, point: Point): PerspectiveQuad {
  const next = { ...quad, [corner]: clampPoint(point) }
  return isValidQuad(next) ? next : quad
}

export function rotateQuad(quad: PerspectiveQuad, clockwise: boolean): PerspectiveQuad {
  const rotate = (point: Point): Point =>
    clockwise ? { x: 1 - point.y, y: point.x } : { x: point.y, y: 1 - point.x }
  if (clockwise) {
    return {
      nw: rotate(quad.sw),
      ne: rotate(quad.nw),
      se: rotate(quad.ne),
      sw: rotate(quad.se),
    }
  }
  return {
    nw: rotate(quad.ne),
    ne: rotate(quad.se),
    se: rotate(quad.sw),
    sw: rotate(quad.nw),
  }
}

export function flipQuad(quad: PerspectiveQuad, horizontal: boolean): PerspectiveQuad {
  if (horizontal) {
    return {
      nw: { x: 1 - quad.ne.x, y: quad.ne.y },
      ne: { x: 1 - quad.nw.x, y: quad.nw.y },
      se: { x: 1 - quad.sw.x, y: quad.sw.y },
      sw: { x: 1 - quad.se.x, y: quad.se.y },
    }
  }
  return {
    nw: { x: quad.sw.x, y: 1 - quad.sw.y },
    ne: { x: quad.se.x, y: 1 - quad.se.y },
    se: { x: quad.ne.x, y: 1 - quad.ne.y },
    sw: { x: quad.nw.x, y: 1 - quad.nw.y },
  }
}

export function moveQuad(quad: PerspectiveQuad, dx: number, dy: number): PerspectiveQuad {
  const pts = quadPoints(quad)
  const minX = Math.min(...pts.map((point) => point.x))
  const maxX = Math.max(...pts.map((point) => point.x))
  const minY = Math.min(...pts.map((point) => point.y))
  const maxY = Math.max(...pts.map((point) => point.y))
  const shiftX = Math.min(1 - maxX, Math.max(-minX, dx))
  const shiftY = Math.min(1 - maxY, Math.max(-minY, dy))
  return {
    nw: { x: quad.nw.x + shiftX, y: quad.nw.y + shiftY },
    ne: { x: quad.ne.x + shiftX, y: quad.ne.y + shiftY },
    se: { x: quad.se.x + shiftX, y: quad.se.y + shiftY },
    sw: { x: quad.sw.x + shiftX, y: quad.sw.y + shiftY },
  }
}

export function perspectivePixels(
  quad: PerspectiveQuad,
  width: number,
  height: number,
  aspect: number | null,
) {
  const nw = scale(quad.nw, width, height)
  const ne = scale(quad.ne, width, height)
  const se = scale(quad.se, width, height)
  const sw = scale(quad.sw, width, height)
  let w = Math.max(1, Math.round(Math.max(distance(nw, ne), distance(sw, se))))
  let h = Math.max(1, Math.round(Math.max(distance(nw, sw), distance(ne, se))))
  if (aspect && aspect > 0) {
    if (w / h > aspect) w = Math.max(1, Math.round(h * aspect))
    else h = Math.max(1, Math.round(w / aspect))
  }
  return { w, h }
}

export function warpPerspective(
  source: ImageData,
  quad: PerspectiveQuad,
  outWidth: number,
  outHeight: number,
): ImageData | null {
  if (outWidth < 1 || outHeight < 1) return null
  const srcW = source.width
  const srcH = source.height
  const dest = [
    { x: 0, y: 0 },
    { x: outWidth - 1, y: 0 },
    { x: outWidth - 1, y: outHeight - 1 },
    { x: 0, y: outHeight - 1 },
  ]
  const src = [
    scale(quad.nw, srcW, srcH),
    scale(quad.ne, srcW, srcH),
    scale(quad.se, srcW, srcH),
    scale(quad.sw, srcW, srcH),
  ]
  const homography = solveHomography(dest, src)
  if (!homography) return null

  const output = new ImageData(outWidth, outHeight)
  const srcData = source.data
  const outData = output.data

  for (let y = 0; y < outHeight; y++) {
    for (let x = 0; x < outWidth; x++) {
      const mapped = applyHomography(homography, x, y)
      sampleBilinear(srcData, srcW, srcH, mapped.x, mapped.y, outData, (y * outWidth + x) * 4)
    }
  }

  return output
}

function quadArea(quad: PerspectiveQuad): number {
  const pts = quadPoints(quad)
  let sum = 0
  for (let i = 0; i < 4; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % 4]
    sum += a.x * b.y - b.x * a.y
  }
  return Math.abs(sum) / 2
}

function scale(point: Point, width: number, height: number): Point {
  return { x: point.x * width, y: point.y * height }
}

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

function solveHomography(from: Point[], to: Point[]): number[] | null {
  const matrix: number[][] = []
  const values: number[] = []
  for (let i = 0; i < 4; i++) {
    const { x, y } = from[i]
    const { x: u, y: v } = to[i]
    matrix.push([x, y, 1, 0, 0, 0, -u * x, -u * y])
    values.push(u)
    matrix.push([0, 0, 0, x, y, 1, -v * x, -v * y])
    values.push(v)
  }
  return solveLinear(matrix, values)
}

function solveLinear(matrix: number[][], values: number[]): number[] | null {
  const n = values.length
  const a = matrix.map((row, i) => [...row, values[i]])
  for (let col = 0; col < n; col++) {
    let pivot = col
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row
    }
    if (Math.abs(a[pivot][col]) < 1e-10) return null
    if (pivot !== col) {
      const swap = a[col]
      a[col] = a[pivot]
      a[pivot] = swap
    }
    const divisor = a[col][col]
    for (let j = col; j <= n; j++) a[col][j] /= divisor
    for (let row = 0; row < n; row++) {
      if (row === col) continue
      const factor = a[row][col]
      for (let j = col; j <= n; j++) a[row][j] -= factor * a[col][j]
    }
  }
  return a.map((row) => row[n])
}

function applyHomography(h: number[], x: number, y: number): Point {
  const w = h[6] * x + h[7] * y + 1
  if (Math.abs(w) < 1e-10) return { x: 0, y: 0 }
  return {
    x: (h[0] * x + h[1] * y + h[2]) / w,
    y: (h[3] * x + h[4] * y + h[5]) / w,
  }
}

function sampleBilinear(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  x: number,
  y: number,
  out: Uint8ClampedArray,
  offset: number,
) {
  const sx = Math.min(width - 1, Math.max(0, x))
  const sy = Math.min(height - 1, Math.max(0, y))
  const x0 = Math.floor(sx)
  const y0 = Math.floor(sy)
  const x1 = Math.min(x0 + 1, width - 1)
  const y1 = Math.min(y0 + 1, height - 1)
  const fx = sx - x0
  const fy = sy - y0
  const i00 = (y0 * width + x0) * 4
  const i10 = (y0 * width + x1) * 4
  const i01 = (y1 * width + x0) * 4
  const i11 = (y1 * width + x1) * 4
  for (let channel = 0; channel < 4; channel++) {
    const top = data[i00 + channel] * (1 - fx) + data[i10 + channel] * fx
    const bottom = data[i01 + channel] * (1 - fx) + data[i11 + channel] * fx
    out[offset + channel] = top * (1 - fy) + bottom * fy
  }
}
