export type ExcelCell = string | number | boolean | null

export type ExcelTable = {
  headers: string[]
  rows: ExcelCell[][]
}

export type ExcelTableResult =
  | {
      ok: true
      table: ExcelTable
      summary: string
    }
  | {
      ok: false
      error: string
    }

export function jsonToTable(input: string): ExcelTableResult {
  const source = input.trim()
  if (!source) return { ok: false, error: 'Paste JSON to convert it.' }

  let value: unknown
  try {
    value = JSON.parse(source)
  } catch (error) {
    const message = error instanceof SyntaxError ? error.message : 'Invalid JSON'
    return { ok: false, error: message }
  }

  const table = tableFromValue(value)
  const rowLabel = table.rows.length === 1 ? 'row' : 'rows'
  const columnLabel = table.headers.length === 1 ? 'column' : 'columns'
  return {
    ok: true,
    table,
    summary: `${table.rows.length} ${rowLabel} · ${table.headers.length} ${columnLabel}`,
  }
}

export function tableToXlsx(table: ExcelTable): Blob {
  const files = [
    { name: '[Content_Types].xml', data: encode(contentTypesXml()) },
    { name: '_rels/.rels', data: encode(rootRelsXml()) },
    { name: 'xl/workbook.xml', data: encode(workbookXml()) },
    { name: 'xl/_rels/workbook.xml.rels', data: encode(workbookRelsXml()) },
    { name: 'xl/worksheets/sheet1.xml', data: encode(sheetXml(table)) },
  ]
  const bytes = zipStore(files)
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return new Blob([copy], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

function tableFromValue(value: unknown): ExcelTable {
  if (Array.isArray(value)) return tableFromArray(value)
  if (isRecord(value)) {
    const flat = flatten(value)
    const entries = Object.entries(flat)
    return {
      headers: ['Key', 'Value'],
      rows: entries.map(([key, cell]) => [key, cell]),
    }
  }
  return { headers: ['Value'], rows: [[toCell(value)]] }
}

function tableFromArray(value: unknown[]): ExcelTable {
  if (value.length === 0) return { headers: [], rows: [] }

  if (value.every(isRecord)) {
    const flats = value.map((item) => flatten(item))
    const headers: string[] = []
    for (const flat of flats) {
      for (const key of Object.keys(flat)) {
        if (!headers.includes(key)) headers.push(key)
      }
    }
    return {
      headers,
      rows: flats.map((flat) => headers.map((header) => (header in flat ? flat[header] : null))),
    }
  }

  if (value.every(Array.isArray)) {
    const width = value.reduce((max, row) => Math.max(max, row.length), 0)
    return {
      headers: Array.from({ length: width }, (_, index) => `Column ${index + 1}`),
      rows: value.map((row) => Array.from({ length: width }, (_, index) => toCell(row[index]))),
    }
  }

  return {
    headers: ['Value'],
    rows: value.map((item) => [isRecord(item) || Array.isArray(item) ? JSON.stringify(item) : toCell(item)]),
  }
}

function flatten(value: Record<string, unknown>, prefix = ''): Record<string, ExcelCell> {
  const flat: Record<string, ExcelCell> = {}
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (isRecord(child)) {
      const nested = flatten(child, path)
      if (Object.keys(nested).length === 0) flat[path] = '{}'
      else Object.assign(flat, nested)
    } else if (Array.isArray(child)) {
      flat[path] = JSON.stringify(child)
    } else {
      flat[path] = toCell(child)
    }
  }
  return flat
}

function toCell(value: unknown): ExcelCell {
  if (value === null || value === undefined) return null
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value
  return JSON.stringify(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function sheetXml(table: ExcelTable): string {
  const rows = [table.headers, ...table.rows.map((row) => row.map((cell) => cell))]
  const body = rows
    .map((row, rowIndex) => {
      const cells = row
        .map((cell, columnIndex) => cellXml(cell, columnIndex, rowIndex + 1, rowIndex === 0))
        .join('')
      return `<row r="${rowIndex + 1}">${cells}</row>`
    })
    .join('')
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`
}

function cellXml(cell: ExcelCell, columnIndex: number, rowNumber: number, header: boolean): string {
  const ref = `${columnName(columnIndex)}${rowNumber}`
  if (header || typeof cell === 'string') {
    return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(String(cell ?? ''))}</t></is></c>`
  }
  if (typeof cell === 'number' && Number.isFinite(cell)) {
    return `<c r="${ref}"><v>${cell}</v></c>`
  }
  if (typeof cell === 'boolean') {
    return `<c r="${ref}" t="b"><v>${cell ? 1 : 0}</v></c>`
  }
  return `<c r="${ref}"/>`
}

function columnName(index: number): string {
  let n = index + 1
  let name = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    name = String.fromCharCode(65 + rem) + name
    n = Math.floor((n - 1) / 26)
  }
  return name
}

function contentTypesXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`
}

function rootRelsXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
}

function workbookXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets>
</workbook>`
}

function workbookRelsXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`
}

function escapeXml(value: string): string {
  let cleaned = ''
  for (const char of value) {
    const code = char.charCodeAt(0)
    if (code < 32 && code !== 9 && code !== 10 && code !== 13) continue
    cleaned += char
  }
  return cleaned
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function encode(text: string): Uint8Array {
  return new TextEncoder().encode(text)
}

function zipStore(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const locals: Uint8Array[] = []
  const centrals: Uint8Array[] = []
  let offset = 0

  for (const file of files) {
    const name = encode(file.name)
    const crc = crc32(file.data)
    const local = new Uint8Array(30 + name.length + file.data.length)
    const localView = new DataView(local.buffer)
    localView.setUint32(0, 0x04034b50, true)
    localView.setUint16(4, 20, true)
    localView.setUint16(8, 0, true)
    localView.setUint32(14, crc, true)
    localView.setUint32(18, file.data.length, true)
    localView.setUint32(22, file.data.length, true)
    localView.setUint16(26, name.length, true)
    local.set(name, 30)
    local.set(file.data, 30 + name.length)
    locals.push(local)

    const central = new Uint8Array(46 + name.length)
    const centralView = new DataView(central.buffer)
    centralView.setUint32(0, 0x02014b50, true)
    centralView.setUint16(4, 20, true)
    centralView.setUint16(6, 20, true)
    centralView.setUint32(16, crc, true)
    centralView.setUint32(20, file.data.length, true)
    centralView.setUint32(24, file.data.length, true)
    centralView.setUint16(28, name.length, true)
    centralView.setUint32(42, offset, true)
    central.set(name, 46)
    centrals.push(central)
    offset += local.length
  }

  const centralSize = centrals.reduce((sum, part) => sum + part.length, 0)
  const end = new Uint8Array(22)
  const endView = new DataView(end.buffer)
  endView.setUint32(0, 0x06054b50, true)
  endView.setUint16(8, files.length, true)
  endView.setUint16(10, files.length, true)
  endView.setUint32(12, centralSize, true)
  endView.setUint32(16, offset, true)

  const out = new Uint8Array(offset + centralSize + end.length)
  let cursor = 0
  for (const part of locals) {
    out.set(part, cursor)
    cursor += part.length
  }
  for (const part of centrals) {
    out.set(part, cursor)
    cursor += part.length
  }
  out.set(end, cursor)
  return out
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of data) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}
