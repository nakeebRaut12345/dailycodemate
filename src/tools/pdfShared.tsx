import { useEffect, useRef, useState } from 'react'
import { formatBytes } from '../lib/imageCrop'
import { renderPdfPreviews, wordToHtml } from '../lib/pdfTools'
import { buttonClass } from '../ui'

const thumbClass =
  'max-h-48 w-full shrink-0 rounded-lg border border-line bg-code object-contain sm:h-28 sm:w-28 sm:max-h-none'
const pageClass = 'w-full rounded-xl border border-line bg-panel'

type PdfThumb = { url: string; pages: number }

export function PdfFileList({
  files,
  onMove,
  onRemove,
  previewImages = false,
  previewPdfs = false,
}: {
  files: File[]
  onMove: (index: number, direction: -1 | 1) => void
  onRemove: (index: number) => void
  previewImages?: boolean
  previewPdfs?: boolean
}) {
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const [pdfThumbs, setPdfThumbs] = useState<PdfThumb[]>([])
  const pdfCache = useRef(new Map<File, PdfThumb>())

  useEffect(() => {
    if (!previewImages) {
      setImagePreviews([])
      return
    }
    const next = files.map((file) => URL.createObjectURL(file))
    setImagePreviews(next)
    return () => {
      for (const url of next) URL.revokeObjectURL(url)
    }
  }, [files, previewImages])

  useEffect(() => {
    const cache = pdfCache.current
    return () => {
      for (const thumb of cache.values()) {
        if (thumb.url) URL.revokeObjectURL(thumb.url)
      }
      cache.clear()
    }
  }, [])

  useEffect(() => {
    if (!previewPdfs) {
      setPdfThumbs([])
      return
    }

    const cache = pdfCache.current
    const keep = new Set(files)
    for (const [file, thumb] of cache) {
      if (!keep.has(file)) {
        if (thumb.url) URL.revokeObjectURL(thumb.url)
        cache.delete(file)
      }
    }

    let cancelled = false

    async function load() {
      const next: PdfThumb[] = []
      for (const file of files) {
        const cached = cache.get(file)
        if (cached) {
          next.push(cached)
          continue
        }
        try {
          const result = await renderPdfPreviews(file, { maxPages: 1, scale: 0.45 })
          const thumb = {
            url: result.blobs[0] ? URL.createObjectURL(result.blobs[0]) : '',
            pages: result.pageCount,
          }
          if (cancelled) {
            if (thumb.url) URL.revokeObjectURL(thumb.url)
            return
          }
          cache.set(file, thumb)
          next.push(thumb)
        } catch {
          if (cancelled) return
          const thumb = { url: '', pages: 0 }
          cache.set(file, thumb)
          next.push(thumb)
        }
      }
      if (!cancelled) setPdfThumbs(next)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [files, previewPdfs])

  if (files.length === 0) return null

  return (
    <ul className="mb-4 grid gap-2">
      {files.map((file, index) => {
        const imageSrc = previewImages ? imagePreviews[index] : ''
        const pdfThumb = previewPdfs ? pdfThumbs[index] : undefined
        const previewSrc = imageSrc || pdfThumb?.url || ''
        const pageLabel =
          pdfThumb && pdfThumb.pages > 0 ? `${pdfThumb.pages} ${pdfThumb.pages === 1 ? 'page' : 'pages'}` : ''

        return (
          <li
            key={`${file.name}-${file.size}-${index}`}
            className="flex flex-col gap-3 rounded-xl border border-line bg-panel px-3 py-3 sm:flex-row sm:items-center"
          >
            {previewSrc ? (
              <img src={previewSrc} alt={`Preview of ${file.name}`} className={thumbClass} />
            ) : previewPdfs || previewImages ? (
              <div className={`${thumbClass} flex items-center justify-center text-[12px] text-muted`}>
                {previewPdfs && !pdfThumb ? 'Loading' : 'No preview'}
              </div>
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{file.name}</p>
              <p className="text-[12px] text-muted">
                {formatBytes(file.size)}
                {pageLabel ? ` · ${pageLabel}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={buttonClass} onClick={() => onMove(index, -1)} disabled={index === 0}>
                Up
              </button>
              <button
                type="button"
                className={buttonClass}
                onClick={() => onMove(index, 1)}
                disabled={index === files.length - 1}
              >
                Down
              </button>
              <button type="button" className={buttonClass} onClick={() => onRemove(index)}>
                Remove
              </button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function PdfFilePreview({ file, maxPages = 12 }: { file: File | null; maxPages?: number }) {
  const [pages, setPages] = useState<string[]>([])
  const [pageCount, setPageCount] = useState(0)
  const [status, setStatus] = useState('')

  useEffect(() => {
    if (!file) {
      setPages([])
      setPageCount(0)
      setStatus('')
      return
    }

    let cancelled = false
    const urls: string[] = []
    setPages([])
    setPageCount(0)
    setStatus('Loading preview…')

    void renderPdfPreviews(file, { maxPages, scale: 1.15 })
      .then((result) => {
        const next = result.blobs.map((blob) => URL.createObjectURL(blob))
        if (cancelled) {
          for (const url of next) URL.revokeObjectURL(url)
          return
        }
        urls.push(...next)
        setPages(next)
        setPageCount(result.pageCount)
        setStatus('')
      })
      .catch((caught: unknown) => {
        if (cancelled) return
        setStatus(caught instanceof Error ? caught.message : 'Could not preview that PDF.')
      })

    return () => {
      cancelled = true
      for (const url of urls) URL.revokeObjectURL(url)
    }
  }, [file, maxPages])

  if (!file) return null

  return (
    <div className="mb-4">
      <p className="mb-3 text-sm text-ink">
        {file.name}
        {pageCount > 0 ? ` · ${pageCount} ${pageCount === 1 ? 'page' : 'pages'} · ${formatBytes(file.size)}` : ` · ${formatBytes(file.size)}`}
      </p>
      {status ? <p className="mb-3 text-sm text-muted">{status}</p> : null}
      {pages.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {pages.map((src, index) => (
            <img key={src} src={src} alt={`${file.name} page ${index + 1}`} className={pageClass} />
          ))}
        </div>
      ) : null}
      {pageCount > pages.length && pages.length > 0 ? (
        <p className="mt-3 text-sm text-muted">
          Showing the first {pages.length} of {pageCount} pages.
        </p>
      ) : null}
    </div>
  )
}

export function WordFilePreview({ file }: { file: File | null }) {
  const [html, setHtml] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    if (!file) {
      setHtml('')
      setStatus('')
      return
    }

    let cancelled = false
    setHtml('')
    setStatus('Loading preview…')

    void wordToHtml(file)
      .then((next) => {
        if (cancelled) return
        setHtml(next)
        setStatus('')
      })
      .catch((caught: unknown) => {
        if (cancelled) return
        setStatus(caught instanceof Error ? caught.message : 'Could not preview that Word file.')
      })

    return () => {
      cancelled = true
    }
  }, [file])

  if (!file) return null

  return (
    <div className="mb-4">
      <p className="mb-3 text-sm text-ink">
        {file.name} · {formatBytes(file.size)}
      </p>
      {status ? <p className="mb-3 text-sm text-muted">{status}</p> : null}
      {html ? (
        <div
          className="word-preview max-h-[32rem] overflow-auto rounded-xl border border-line bg-panel px-4 py-4 text-sm text-ink"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : null}
    </div>
  )
}
