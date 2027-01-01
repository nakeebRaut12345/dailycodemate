import { useRef, useState } from 'react'
import { downloadBlob, fileBaseName } from '../lib/download'
import { createSamplePdf, pdfToDocx } from '../lib/pdfTools'
import { actionsClass, bannerErrorClass, bannerOkClass, buttonClass, primaryButtonClass } from '../ui'
import { PdfFilePreview } from './pdfShared'

export function PdfToWord() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [summary, setSummary] = useState('')

  async function convert(nextFile = file) {
    if (!nextFile) return
    setBusy(true)
    setError('')
    try {
      const blob = await pdfToDocx(nextFile)
      const name = `${fileBaseName(nextFile.name, 'document')}.docx`
      const saved = await downloadBlob(blob, name)
      if (saved) setSummary(`Saved ${name}.`)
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
      setFile(await createSamplePdf('Sample PDF', ['This sample PDF can be turned into a Word file.', 'Text is extracted in the browser.']))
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
      <div className={`${actionsClass} mb-4`}>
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

      <input
        ref={fileRef}
        className="sr-only"
        type="file"
        accept="application/pdf,.pdf"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          setFile(event.target.files?.[0] ?? null)
          setError('')
          setSummary('')
          event.target.value = ''
        }}
      />

      <p className="mb-4 text-sm text-muted">
        Extract text from a PDF into a .docx file. Scanned pages and complex layouts may not convert cleanly. Nothing is
        uploaded.
      </p>

      <PdfFilePreview file={file} />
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
    </div>
  )
}
