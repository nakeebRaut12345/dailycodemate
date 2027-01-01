import { useRef, useState } from 'react'
import { downloadBlob, fileBaseName } from '../lib/download'
import { createSamplePdf, imagesToDownload, pdfToImages, type PdfImageFormat } from '../lib/pdfTools'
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
import { PdfFilePreview } from './pdfShared'

export function PdfToImage() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [format, setFormat] = useState<PdfImageFormat>('png')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [summary, setSummary] = useState('')

  async function convert(nextFile = file) {
    if (!nextFile) return
    setBusy(true)
    setError('')
    try {
      const images = await pdfToImages(nextFile, format)
      const download = await imagesToDownload(images, `${fileBaseName(nextFile.name, 'pdf')}-images.zip`)
      const saved = await downloadBlob(download.blob, download.name)
      if (saved) {
        setSummary(
          images.length === 1
            ? `Saved ${download.name}.`
            : `Saved ${images.length} pages as ${download.name}.`,
        )
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not convert that PDF.')
    } finally {
      setBusy(false)
    }
  }

  async function loadSample() {
    setBusy(true)
    setError('')
    try {
      const sample = await createSamplePdf('Sample PDF', ['This sample page can be saved as an image.', 'PDF to image stays in the browser.'])
      setFile(sample)
      setSummary('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create the sample PDF.')
    } finally {
      setBusy(false)
    }
  }

  function clear() {
    setFile(null)
    setError('')
    setSummary('')
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div>
      <div className={toolbarClass}>
        <label className={fieldClass}>
          Image format
          <select
            className={inputClass}
            value={format}
            onChange={(event) => setFormat(event.target.value as PdfImageFormat)}
          >
            <option value="png">PNG</option>
            <option value="jpeg">JPEG</option>
          </select>
        </label>
        <div className={actionsClass}>
          <button type="button" className={primaryButtonClass} onClick={() => fileRef.current?.click()} disabled={busy}>
            Choose PDF
          </button>
          <button type="button" className={buttonClass} onClick={() => void convert()} disabled={busy || !file}>
            Convert
          </button>
          <button type="button" className={buttonClass} onClick={clear} disabled={busy || !file}>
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
        accept="application/pdf,.pdf"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const next = event.target.files?.[0] ?? null
          setFile(next)
          setError('')
          setSummary('')
          event.target.value = ''
        }}
      />

      <p className="mb-4 text-sm text-muted">
        Convert each PDF page to an image. One page downloads as PNG or JPEG. Several pages download as a ZIP. Nothing is
        uploaded.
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

      <PdfFilePreview file={file} />
    </div>
  )
}
