import { useRef, useState } from 'react'
import { downloadBlob } from '../lib/download'
import { createSamplePdf, mergePdfs } from '../lib/pdfTools'
import { actionsClass, bannerErrorClass, bannerOkClass, buttonClass, primaryButtonClass } from '../ui'
import { moveItem } from '../lib/moveItem'
import { PdfFileList } from './pdfShared'

export function PdfMerger() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [summary, setSummary] = useState('')

  function addFiles(list: FileList | null) {
    if (!list) return
    const next = [...list].filter((file) => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'))
    if (next.length === 0) {
      setError('Choose PDF files only.')
      return
    }
    setFiles((current) => [...current, ...next])
    setError('')
    setSummary('')
  }

  async function merge() {
    setBusy(true)
    setError('')
    try {
      const blob = await mergePdfs(files)
      const saved = await downloadBlob(blob, 'merged.pdf')
      if (saved) setSummary(`Merged ${files.length} files into merged.pdf.`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not merge those PDFs.')
    } finally {
      setBusy(false)
    }
  }

  async function loadSample() {
    setBusy(true)
    setError('')
    try {
      const first = await createSamplePdf('Sample A', ['First sample PDF for merging.', 'Page 1 of file A.'])
      const second = await createSamplePdf('Sample B', ['Second sample PDF for merging.', 'Page 1 of file B.'])
      setFiles([first, second])
      setSummary('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create the sample PDFs.')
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
      <div className={`${actionsClass} mb-4`}>
        <button type="button" className={primaryButtonClass} onClick={() => fileRef.current?.click()} disabled={busy}>
          Choose PDFs
        </button>
        <button type="button" className={buttonClass} onClick={() => void merge()} disabled={busy || files.length < 2}>
          Merge
        </button>
        <button type="button" className={buttonClass} onClick={clear} disabled={busy || files.length === 0}>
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
        multiple
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          addFiles(event.target.files)
          event.target.value = ''
        }}
      />

      <p className="mb-4 text-sm text-muted">
        Choose two or more PDFs, arrange the order, then merge. Files stay in this browser and are not uploaded.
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
        previewPdfs
        onMove={(index, direction) => setFiles((current) => moveItem(current, index, direction))}
        onRemove={(index) => setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))}
      />
    </div>
  )
}
