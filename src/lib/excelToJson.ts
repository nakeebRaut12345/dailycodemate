export type ExcelJsonResult =
  | {
      ok: true
      json: string
      summary: string
    }
  | {
      ok: false
      error: string
    }

type ZipEntry = {
  name: string
  method: number
  compressedSize: number
  dataOffset: number
}

type SheetJson = Record<string, string | number | boolean | null>[]

const MAX_BYTES = 15 * 1024 * 1024
const MAX_ROWS = 50000

export async function excelFileToJson(file: File): Promise<ExcelJsonResult> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.xls') && !name.endsWith('.xlsx') && !name.endsWith('.xlsm')) {
    return { ok: false, error: 'Upload an .xlsx file. Older .xls workbooks are not supported.' }
  }
  if (!name.endsWith('.xlsx') && !name.endsWith('.xlsm')) {
    return { ok: false, error: 'Upload an Excel .xlsx file.' }
  }
  if (file.size === 0) return { ok: false, error: 'That Excel file is empty.' }
  if (file.size > MAX_BYTES) return { ok: false, error: 'That Excel file is larger than 15 MB.' }

  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    const files = await unzip(bytes)
    const workbook = parseWorkbook(files)
    const sheets = workbook.sheets
    if (sheets.length === 0) return { ok: false, error: 'That workbook has no sheets.' }

    const converted: Record<string, SheetJson> = {}
    let rowCount = 0
    for (const sheet of sheets) {
      const rows = sheetToJson(files, sheet.path, workbook)
      converted[sheet.name] = rows
      rowCount += rows.length
    }

    const payload = sheets.length === 1 ? converted[sheets[0].name] : converted
    const json = `${JSON.stringify(payload, null, 2)}\n`
    const sheetLabel = sheets.length === 1 ? 'sheet' : 'sheets'
    const rowLabel = rowCount === 1 ? 'row' : 'rows'
    return {
      ok: true,
      json,
      summary: `${sheets.length} ${sheetLabel} · ${rowCount} ${rowLabel}`,
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not read that Excel file.'
    return { ok: false, error: message }
  }
}

function parseWorkbook(files: Map<string, Uint8Array>): {
  sheets: { name: string; path: string }[]
  sharedStrings: string[]
  dateStyles: Set<number>
  date1904: boolean
} {
  const workbookXml = readXml(files, 'xl/workbook.xml')
  const relsXml = readXml(files, 'xl/_rels/workbook.xml.rels')
  const rels = new Map<string, string>()
  for (const rel of elements(relsXml, 'Relationship')) {
    const id = rel.getAttribute('Id')
    const target = rel.getAttribute('Target')
    if (id && target) rels.set(id, resolveXlPath(target))
  }

  const sheets: { name: string; path: string }[] = []
  for (const sheet of elements(workbookXml, 'sheet')) {
    const name = sheet.getAttribute('name')?.trim() || `Sheet ${sheets.length + 1}`
    const relId =
      sheet.getAttribute('r:id') ??
      sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')
    const path = relId ? rels.get(relId) : undefined
    if (!path) continue
    sheets.push({ name, path })
  }

  const date1904 = elements(workbookXml, 'workbookPr').some((node) => {
    const value = node.getAttribute('date1904')
    return value === '1' || value === 'true'
  })

  return {
    sheets,
    sharedStrings: readSharedStrings(files),
    dateStyles: readDateStyles(files),
    date1904,
  }
}

function sheetToJson(
  files: Map<string, Uint8Array>,
  path: string,
  workbook: { sharedStrings: string[]; dateStyles: Set<number>; date1904: boolean },
): SheetJson {
  const xml = readXml(files, path)
  const grid = new Map<number, Map<number, string | number | boolean | null>>()
  let maxRow = 0
  let maxCol = 0

  for (const cell of elements(xml, 'c')) {
    const ref = cell.getAttribute('r')
    if (!ref) continue
    const point = parseRef(ref)
    if (!point) continue
    const value = cellValue(cell, workbook)
    if (value === null || value === '') continue
    let row = grid.get(point.row)
    if (!row) {
      row = new Map()
      grid.set(point.row, row)
    }
    row.set(point.col, value)
    maxRow = Math.max(maxRow, point.row)
    maxCol = Math.max(maxCol, point.col)
  }

  if (maxRow === 0) return []
  if (maxRow > MAX_ROWS) throw new Error('That sheet has more than 50,000 rows.')

  let headerRow = 1
  while (headerRow <= maxRow && isEmptyRow(grid.get(headerRow))) headerRow += 1
  if (headerRow > maxRow) return []

  const headers = uniqueHeaders(grid.get(headerRow), maxCol)
  const rows: SheetJson = []
  for (let rowNumber = headerRow + 1; rowNumber <= maxRow; rowNumber += 1) {
    const row = grid.get(rowNumber)
    if (isEmptyRow(row)) continue
    const item: Record<string, string | number | boolean | null> = {}
    headers.forEach((header, index) => {
      item[header] = row?.get(index + 1) ?? null
    })
    rows.push(item)
  }
  return rows
}

function cellValue(
  cell: Element,
  workbook: { sharedStrings: string[]; dateStyles: Set<number>; date1904: boolean },
): string | number | boolean | null {
  const type = cell.getAttribute('t')
  if (type === 'inlineStr') return textContent(cell, 'is')
  if (type === 's') {
    const index = Number(firstValue(cell))
    return workbook.sharedStrings[index] ?? ''
  }
  if (type === 'b') return firstValue(cell) === '1'
  if (type === 'str' || type === 'e') return firstValue(cell)

  const raw = firstValue(cell)
  if (raw === '') return null
  const numeric = Number(raw)
  if (!Number.isFinite(numeric)) return raw

  const style = Number(cell.getAttribute('s') ?? '0')
  if (workbook.dateStyles.has(style)) return formatExcelDate(numeric, workbook.date1904)
  return numeric
}

function readSharedStrings(files: Map<string, Uint8Array>): string[] {
  const data = files.get('xl/sharedStrings.xml')
  if (!data) return []
  const xml = parseXml(decode(data), 'xl/sharedStrings.xml')
  return elements(xml, 'si').map((item) => richText(item))
}

function readDateStyles(files: Map<string, Uint8Array>): Set<number> {
  const styles = new Set<number>()
  const data = files.get('xl/styles.xml')
  if (!data) return styles
  const xml = parseXml(decode(data), 'xl/styles.xml')
  const formats = new Map<number, string>()
  for (const format of elements(xml, 'numFmt')) {
    const id = Number(format.getAttribute('numFmtId'))
    const code = format.getAttribute('formatCode')
    if (Number.isFinite(id) && code) formats.set(id, code)
  }

  const cellXfs = elements(xml, 'cellXfs')[0]
  if (!cellXfs) return styles
  elements(cellXfs, 'xf').forEach((xf, index) => {
    const id = Number(xf.getAttribute('numFmtId') ?? '0')
    if (isDateFormat(id, formats.get(id))) styles.add(index)
  })
  return styles
}

function isDateFormat(id: number, custom?: string): boolean {
  if ((id >= 14 && id <= 22) || (id >= 45 && id <= 47)) return true
  if (!custom) return false
  const cleaned = custom.replace(/"[^"]*"/g, '').replace(/\[[^\]]*]/g, '').toLowerCase()
  return /[ydhs]/.test(cleaned) || cleaned.includes('am/pm')
}

function formatExcelDate(serial: number, date1904: boolean): string {
  const utc = date1904 ? (serial - 24107) * 86400000 : (serial - 25569) * 86400000
  const date = new Date(Math.round(utc))
  if (Number.isNaN(date.getTime())) return String(serial)
  const iso = date.toISOString()
  if (iso.endsWith('T00:00:00.000Z')) return iso.slice(0, 10)
  if (serial > 0 && serial < 1) return iso.slice(11, 19)
  return iso.slice(0, 19)
}

function uniqueHeaders(row: Map<number, string | number | boolean | null> | undefined, maxCol: number): string[] {
  const used = new Map<string, number>()
  const headers: string[] = []
  for (let col = 1; col <= maxCol; col += 1) {
    const raw = row?.get(col)
    const base = raw === null || raw === undefined || raw === '' ? `Column ${col}` : String(raw)
    const count = used.get(base) ?? 0
    used.set(base, count + 1)
    headers.push(count === 0 ? base : `${base}_${count + 1}`)
  }
  return headers
}

function isEmptyRow(row: Map<number, string | number | boolean | null> | undefined): boolean {
  if (!row || row.size === 0) return true
  for (const value of row.values()) {
    if (value !== null && value !== '') return false
  }
  return true
}

function parseRef(ref: string): { row: number; col: number } | null {
  const match = /^([A-Z]+)(\d+)$/i.exec(ref)
  if (!match) return null
  let col = 0
  for (const char of match[1].toUpperCase()) {
    col = col * 26 + (char.charCodeAt(0) - 64)
  }
  return { row: Number(match[2]), col }
}

function firstValue(cell: Element): string {
  const value = elements(cell, 'v')[0]
  return value?.textContent ?? ''
}

function textContent(cell: Element, local: string): string {
  const node = elements(cell, local)[0]
  return node ? richText(node) : ''
}

function richText(node: Element): string {
  const parts: string[] = []
  for (const child of node.querySelectorAll('*')) {
    if (child.localName !== 't') continue
    if (child.parentElement?.localName === 'rPh') continue
    parts.push(child.textContent ?? '')
  }
  return parts.join('')
}

function readXml(files: Map<string, Uint8Array>, path: string): Document {
  const data = files.get(path)
  if (!data) throw new Error(`That Excel file is missing ${path}.`)
  return parseXml(decode(data), path)
}

function parseXml(text: string, path: string): Document {
  const xml = new DOMParser().parseFromString(text, 'application/xml')
  if (xml.querySelector('parsererror')) throw new Error(`Could not read ${path}.`)
  return xml
}

function elements(root: ParentNode, local: string): Element[] {
  return [...root.querySelectorAll('*')].filter((node) => node.localName === local)
}

function resolveXlPath(target: string): string {
  const cleaned = target.replace(/^\//, '')
  if (cleaned.startsWith('xl/')) return cleaned
  return `xl/${cleaned.replace(/^\.\//, '')}`
}

async function unzip(bytes: Uint8Array): Promise<Map<string, Uint8Array>> {
  if (bytes.length < 22) throw new Error('That file is not a valid Excel workbook.')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const eocd = findEocd(view, bytes.length)
  if (eocd < 0) throw new Error('That file is not a valid Excel workbook.')

  const entries = view.getUint16(eocd + 10, true)
  const centralSize = view.getUint32(eocd + 12, true)
  const centralOffset = view.getUint32(eocd + 16, true)
  if (entries === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) {
    throw new Error('That Excel file uses ZIP64, which is not supported.')
  }

  const files = new Map<string, Uint8Array>()
  let cursor = centralOffset
  for (let index = 0; index < entries; index += 1) {
    if (cursor + 46 > bytes.length || view.getUint32(cursor, true) !== 0x02014b50) {
      throw new Error('That Excel file is damaged.')
    }
    const method = view.getUint16(cursor + 10, true)
    const compressedSize = view.getUint32(cursor + 20, true)
    const nameLength = view.getUint16(cursor + 28, true)
    const extraLength = view.getUint16(cursor + 30, true)
    const commentLength = view.getUint16(cursor + 32, true)
    const localOffset = view.getUint32(cursor + 42, true)
    const name = decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength)).replaceAll('\\', '/')
    cursor += 46 + nameLength + extraLength + commentLength
    if (name.endsWith('/')) continue

    const entry = readLocalEntry(view, bytes, localOffset, method, compressedSize)
    files.set(name, await inflate(entry))
  }
  return files
}

function readLocalEntry(
  view: DataView,
  bytes: Uint8Array,
  offset: number,
  method: number,
  compressedSize: number,
): ZipEntry & { data: Uint8Array } {
  if (offset + 30 > bytes.length || view.getUint32(offset, true) !== 0x04034b50) {
    throw new Error('That Excel file is damaged.')
  }
  const nameLength = view.getUint16(offset + 26, true)
  const extraLength = view.getUint16(offset + 28, true)
  const dataOffset = offset + 30 + nameLength + extraLength
  if (dataOffset + compressedSize > bytes.length) throw new Error('That Excel file is damaged.')
  return {
    name: '',
    method,
    compressedSize,
    dataOffset,
    data: bytes.subarray(dataOffset, dataOffset + compressedSize),
  }
}

async function inflate(entry: ZipEntry & { data: Uint8Array }): Promise<Uint8Array> {
  if (entry.method === 0) return entry.data
  if (entry.method !== 8) throw new Error('That Excel file uses an unsupported compression method.')
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('This browser cannot unpack that Excel file.')
  }
  const copy = new Uint8Array(entry.data.byteLength)
  copy.set(entry.data)
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

function findEocd(view: DataView, length: number): number {
  const min = Math.max(0, length - 22 - 65535)
  for (let offset = length - 22; offset >= min; offset -= 1) {
    if (view.getUint32(offset, true) !== 0x06054b50) continue
    const comment = view.getUint16(offset + 20, true)
    if (offset + 22 + comment === length) return offset
  }
  return -1
}

function decode(data: Uint8Array): string {
  return new TextDecoder('utf-8').decode(data)
}
