import { useRef, useState } from 'react'
import { downloadBlob } from '../lib/download'
import { createSampleImage, imagesToPdf, type ImagePdfPageMode } from '../lib/pdfTools'
import {
  actionsClass,
  bannerErrorClass,
  bannerOkClass,
  buttonClass,
  fieldClass,
  inputClass,
  primaryButtonClass,
  toolbarClass,
} from '../ui'
import { moveItem } from '../lib/moveItem'
import { PdfFileList } from './pdfShared'

export function ImageToPdf() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<File[]>([])
  const [pageMode, setPageMode] = useState<ImagePdfPageMode>('a4')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [summary, setSummary] = useState('')

  function addFiles(list: FileList | null) {
    if (!list) return
    const next = [...list].filter((file) => file.type.startsWith('image/'))
    if (next.length === 0) {
      setError('Choose image files only.')
      return
    }
    setFiles((current) => [...current, ...next])
    setError('')
    setSummary('')
  }

  async function convert() {
    setBusy(true)
    setError('')
    try {
      const blob = await imagesToPdf(files, pageMode)
      const saved = await downloadBlob(blob, 'images.pdf')
      if (saved) setSummary(`Created images.pdf from ${files.length} ${files.length === 1 ? 'image' : 'images'}.`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not convert those images.')
    } finally {
      setBusy(false)
    }
  }

  async function loadSample() {
    setBusy(true)
    setError('')
    try {
      const first = await createSampleImage('Sample image 1', '#0f6e64')
      const second = await createSampleImage('Sample image 2', '#3a2a05')
      setFiles([first, second])
      setSummary('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create the sample images.')
    } finally {
      setBusy(false)
    }
  }

  function clear() {
    setFiles([])
    setError('')
    setSummary('')
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div>
      <div className={toolbarClass}>
        <label className={fieldClass}>
          Page size
          <select
            className={inputClass}
            value={pageMode}
            onChange={(event) => setPageMode(event.target.value as ImagePdfPageMode)}
          >
            <option value="a4">A4, fit image</option>
            <option value="fit">Match image size</option>
          </select>
        </label>
        <div className={actionsClass}>
          <button type="button" className={primaryButtonClass} onClick={() => fileRef.current?.click()} disabled={busy}>
            Choose images
          </button>
          <button type="button" className={buttonClass} onClick={() => void convert()} disabled={busy || files.length === 0}>
            Convert
          </button>
          <button type="button" className={buttonClass} onClick={clear} disabled={busy || files.length === 0}>
            Clear
          </button>
          <button type="button" className={buttonClass} onClick={() => void loadSample()} disabled={busy}>
            Sample
          </button>
        </div>
      </div>

      <input
        ref={fileRef}
        className="sr-only"
        type="file"
        accept="image/*"
        multiple
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          addFiles(event.target.files)
          event.target.value = ''
        }}
      />

      <p className="mb-4 text-sm text-muted">
        Turn photos into a PDF. JPG, PNG, and WebP stay in this browser and are not uploaded.
      </p>

      {error ? (
        <p className={bannerErrorClass} role="alert">
          {error}
        </p>
      ) : null}
      {summary ? (
        <p className={bannerOkClass} role="status">
          {summary}
        </p>
      ) : null}

      <PdfFileList
        files={files}
        previewImages
        onMove={(index, direction) => setFiles((current) => moveItem(current, index, direction))}
        onRemove={(index) => setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))}
      />
    </div>
  )
}
