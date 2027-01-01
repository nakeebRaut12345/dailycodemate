import { useRef, useState } from 'react'
import { downloadBlob, fileBaseName } from '../lib/download'
import { createSampleDocx, wordToPdf } from '../lib/pdfTools'
import { actionsClass, bannerErrorClass, bannerOkClass, buttonClass, primaryButtonClass } from '../ui'
import { WordFilePreview } from './pdfShared'

export function WordToPdf() {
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
      const blob = await wordToPdf(nextFile)
      const name = `${fileBaseName(nextFile.name, 'document')}.pdf`
      const saved = await downloadBlob(blob, name)
      if (saved) setSummary(`Saved ${name}.`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not convert that Word file.')
    } finally {
      setBusy(false)
    }
  }

  async function loadSample() {
    setBusy(true)
    setError('')
    try {
      setFile(await createSampleDocx())
      setSummary('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create the sample Word file.')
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
          Choose Word file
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
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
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
        Convert a .docx file to PDF in this browser. Layout is approximate, and older .doc files are not supported. Nothing
        is uploaded.
      </p>

      <WordFilePreview file={file} />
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
