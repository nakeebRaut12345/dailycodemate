import { useEffect, useRef, useState } from 'react'
import { copyText } from '../lib/copyText'
import { excelFileToJson } from '../lib/excelToJson'
import { jsonToTable, tableToXlsx, type ExcelTable } from '../lib/jsonToExcel'
import { actionsClass, bannerErrorClass, bannerOkClass, buttonClass, inputClass, primaryButtonClass } from '../ui'

const SAMPLE = `[
  { "name": "Ada", "role": "dev", "active": true },
  { "name": "Lin", "role": "design", "active": false }
]`

const textareaClass =
  'min-h-48 w-full max-w-full resize-y rounded-xl border border-line bg-code p-3.5 font-mono text-[13.5px] leading-relaxed wrap-anywhere text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-60 md:min-h-[280px]'

export function JsonToExcel() {
  const [mode, setMode] = useState<'toExcel' | 'toJson'>('toExcel')

  return (
    <div>
      <div className="mb-4 flex w-full rounded-lg border border-line bg-panel p-1 sm:inline-flex sm:w-auto" role="tablist" aria-label="JSON and Excel conversion">
        {(
          [
            ['toExcel', 'JSON to Excel'],
            ['toJson', 'Excel to JSON'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            className={`h-11 flex-1 cursor-pointer rounded-md px-3 text-sm sm:h-8 sm:flex-none ${
              mode === id ? 'bg-accent text-accent-fg' : 'text-ink'
            }`}
            onClick={() => setMode(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div hidden={mode !== 'toExcel'}>
        <JsonToExcelView />
      </div>
      <div hidden={mode !== 'toJson'}>
        <ExcelToJsonView />
      </div>
    </div>
  )
}

function JsonToExcelView() {
  const nameRef = useRef<HTMLInputElement>(null)
  const [input, setInput] = useState('')
  const [fileName, setFileName] = useState('json')
  const [naming, setNaming] = useState(false)
  const [table, setTable] = useState<ExcelTable | null>(null)
  const [summary, setSummary] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!naming) return
    nameRef.current?.focus()
    nameRef.current?.select()
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setNaming(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [naming])

  function convert() {
    const result = jsonToTable(input)
    if (!result.ok) {
      setError(result.error)
      setTable(null)
      setSummary('')
      return
    }
    setError('')
    setTable(result.table)
    setSummary(result.summary)
  }

  function download() {
    if (!table) return
    const blob = tableToXlsx(table)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = excelFileName(fileName)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setNaming(false)
  }

  function clear() {
    setInput('')
    setFileName('json')
    setNaming(false)
    setTable(null)
    setSummary('')
    setError('')
  }

  return (
    <div>
      <div className={`${actionsClass} mb-4`}>
        <button type="button" className={primaryButtonClass} onClick={convert}>
          Convert
        </button>
        <button type="button" className={buttonClass} onClick={() => setNaming(true)} disabled={!table}>
          Download Excel
        </button>
        <button type="button" className={buttonClass} onClick={clear} disabled={!input && !table && !error}>
          Clear
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={() => {
            setInput(SAMPLE)
            setTable(null)
            setSummary('')
            setError('')
          }}
        >
          Sample
        </button>
      </div>

      <p className="mb-4 text-sm text-muted">
        The workbook is created in this browser. An array of objects becomes rows. Nested objects become dotted columns.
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

      <label className="mb-4 flex min-w-0 flex-col gap-2">
        <span className="text-[13px] text-muted">JSON</span>
        <textarea
          className={textareaClass}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          spellCheck={false}
          placeholder='[{"name":"Ada","role":"dev"}]'
          aria-label="JSON to convert"
        />
      </label>

      <div className="flex min-w-0 flex-col gap-2">
        <span className="text-[13px] text-muted">Preview</span>
        <div className="min-h-48 overflow-auto rounded-xl border border-line bg-panel">
          {table ? (
            table.headers.length === 0 ? (
              <p className="p-3.5 text-sm text-muted">The JSON array is empty.</p>
            ) : (
              <table className="min-w-full border-collapse text-left text-sm">
                <thead>
                  <tr>
                    {table.headers.map((header) => (
                      <th key={header} className="border-b border-line bg-code px-3 py-2 font-medium text-ink">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, cellIndex) => (
                        <td key={cellIndex} className="border-b border-line px-3 py-2 font-mono text-[13px] text-ink">
                          {cell === null ? '' : String(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : (
            <p className="p-3.5 text-sm text-muted">Converted rows appear here.</p>
          )}
        </div>
      </div>

      {naming ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-ink/40 p-4">
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Close file name popup"
            onClick={() => setNaming(false)}
          />
          <form
            className="relative z-10 w-full max-w-sm rounded-xl border border-line bg-panel p-4 shadow-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="excel-name-title"
            onSubmit={(event) => {
              event.preventDefault()
              download()
            }}
          >
            <h2 id="excel-name-title" className="text-base font-medium text-ink">
              Name the Excel file
            </h2>
            <label className="mt-3 flex flex-col gap-1.5 text-[13px] text-muted">
              File name
              <input
                ref={nameRef}
                className={inputClass}
                value={fileName}
                onChange={(event) => setFileName(event.target.value)}
                spellCheck={false}
                placeholder="json"
                aria-label="Excel file name"
              />
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className={buttonClass} onClick={() => setNaming(false)}>
                Cancel
              </button>
              <button type="submit" className={primaryButtonClass}>
                Download
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}

function ExcelToJsonView() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState('')
  const [json, setJson] = useState('')
  const [summary, setSummary] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)

  async function convertFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setFileName(file.name)
    const result = await excelFileToJson(file)
    setBusy(false)
    if (!result.ok) {
      setError(result.error)
      setJson('')
      setSummary('')
      return
    }
    setError('')
    setJson(result.json)
    setSummary(result.summary)
  }

  async function loadSample() {
    const table = jsonToTable(SAMPLE)
    if (!table.ok) return
    const blob = tableToXlsx(table.table)
    const file = new File([blob], 'sample.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    await convertFile(file)
  }

  async function copyJson() {
    if (!json) return
    await copyText(json)
  }

  function downloadJson() {
    if (!json) return
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const base = fileName.replace(/\.(xlsx|xlsm)$/i, '') || 'excel'
    link.href = url
    link.download = `${base}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function clear() {
    setFileName('')
    setJson('')
    setSummary('')
    setError('')
    setBusy(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div>
      <div className={`${actionsClass} mb-4`}>
        <button type="button" className={primaryButtonClass} onClick={() => fileRef.current?.click()} disabled={busy}>
          Choose Excel
        </button>
        <button type="button" className={buttonClass} onClick={() => void copyJson()} disabled={!json}>
          Copy
        </button>
        <button type="button" className={buttonClass} onClick={downloadJson} disabled={!json}>
          Download JSON
        </button>
        <button type="button" className={buttonClass} onClick={clear} disabled={!fileName && !json && !error}>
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
        accept=".xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => void convertFile(event.target.files?.[0])}
      />

      <p className="mb-4 text-sm text-muted">
        Upload an .xlsx file. The first row becomes the JSON keys. Conversion stays in this browser.
      </p>

      {error ? (
        <p className={bannerErrorClass} role="alert">
          {error}
        </p>
      ) : null}
      {summary ? (
        <p className={bannerOkClass} role="status">
          {fileName ? `${fileName} · ` : ''}
          {summary}
        </p>
      ) : null}

      <button
        type="button"
        className={`mb-4 flex min-h-28 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-4 py-6 text-center ${
          dragging ? 'border-accent bg-accent-soft' : 'border-line bg-panel'
        }`}
        onClick={() => fileRef.current?.click()}
        onDragEnter={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          void convertFile(event.dataTransfer.files[0])
        }}
      >
        <span className="text-base font-medium text-ink">{busy ? 'Reading workbook…' : 'Drop an Excel file here'}</span>
        <span className="text-sm text-muted">{fileName || 'or choose an .xlsx file'}</span>
      </button>

      <label className="flex min-w-0 flex-col gap-2">
        <span className="text-[13px] text-muted">JSON</span>
        <textarea
          className={textareaClass}
          value={json}
          readOnly
          spellCheck={false}
          placeholder="JSON from the Excel file appears here"
          aria-label="JSON from Excel"
        />
      </label>
    </div>
  )
}

function excelFileName(value: string): string {
  let base = ''
  for (const char of value.trim().replace(/\.xlsx$/i, '')) {
    const code = char.charCodeAt(0)
    if (code < 32 || '<>:"/\\|?*'.includes(char)) continue
    base += char
  }
  base = base.replace(/[. ]+$/g, '')
  return `${base || 'json'}.xlsx`
}
