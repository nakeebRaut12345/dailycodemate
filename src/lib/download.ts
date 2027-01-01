export const MAX_FILE_BYTES = 25 * 1024 * 1024

export type DownloadPrompt = {
  filename: string
  label: string
}

type PendingDownload = DownloadPrompt & {
  blob: Blob
  resolve: (saved: boolean) => void
}

let pending: PendingDownload | null = null
const listeners = new Set<(prompt: DownloadPrompt | null) => void>()

function currentPrompt(): DownloadPrompt | null {
  return pending ? { filename: pending.filename, label: pending.label } : null
}

function notify() {
  const prompt = currentPrompt()
  listeners.forEach((listener) => listener(prompt))
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadActionLabel(filename: string): string {
  const lower = filename.toLowerCase()
  if (lower.endsWith('.pdf')) return 'Download PDF'
  if (/\.(png|jpe?g|webp|gif)$/.test(lower)) return 'Download image'
  if (/\.(xlsx|xlsm)$/.test(lower)) return 'Download Excel'
  if (lower.endsWith('.json')) return 'Download JSON'
  if (lower.endsWith('.docx')) return 'Download Word'
  if (lower.endsWith('.zip')) return 'Download ZIP'
  return 'Download'
}

export function subscribeDownloadPrompt(listener: (prompt: DownloadPrompt | null) => void) {
  listeners.add(listener)
  listener(currentPrompt())
  return () => {
    listeners.delete(listener)
  }
}

export function cancelPendingDownload() {
  if (!pending) return
  const current = pending
  pending = null
  notify()
  current.resolve(false)
}

export function confirmPendingDownload() {
  if (!pending) return
  const current = pending
  pending = null
  notify()
  saveBlob(current.blob, current.filename)
  current.resolve(true)
}

export function downloadBlob(blob: Blob, filename: string): Promise<boolean> {
  if (listeners.size === 0) {
    saveBlob(blob, filename)
    return Promise.resolve(true)
  }

  if (pending) {
    pending.resolve(false)
    pending = null
  }

  return new Promise((resolve) => {
    pending = {
      blob,
      filename,
      label: downloadActionLabel(filename),
      resolve,
    }
    notify()
  })
}

export function fileBaseName(name: string, fallback: string): string {
  const base = name.replace(/\.[^.]+$/, '').trim()
  return base || fallback
}

export function assertFileSize(file: File) {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`${file.name} is larger than 25 MB.`)
  }
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Could not create the image file.'))
      },
      type,
      quality,
    )
  })
}
