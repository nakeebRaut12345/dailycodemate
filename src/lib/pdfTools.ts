import { Document, Packer, Paragraph, TextRun } from 'docx'
import JSZip from 'jszip'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { assertFileSize, canvasToBlob, fileBaseName } from './download'

export type ImagePdfPageMode = 'fit' | 'a4'
export type PdfImageFormat = 'png' | 'jpeg'

type PdfJs = typeof import('pdfjs-dist')

let pdfjsPromise: Promise<PdfJs> | null = null

async function loadPdfJs(): Promise<PdfJs> {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      const pdfjs = await import('pdfjs-dist')
      const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default
      return pdfjs
    })()
  }
  return pdfjsPromise
}

async function readPdf(file: File) {
  assertFileSize(file)
  const pdfjs = await loadPdfJs()
  const data = new Uint8Array(await file.arrayBuffer())
  try {
    return await pdfjs.getDocument({ data }).promise
  } catch {
    throw new Error(`Could not read ${file.name}. Password-protected PDFs are not supported.`)
  }
}

export async function mergePdfs(files: File[]): Promise<Blob> {
  if (files.length < 2) throw new Error('Choose at least two PDF files to merge.')
  const merged = await PDFDocument.create()

  for (const file of files) {
    assertFileSize(file)
    try {
      const source = await PDFDocument.load(await file.arrayBuffer())
      const pages = await merged.copyPages(source, source.getPageIndices())
      for (const page of pages) merged.addPage(page)
    } catch {
      throw new Error(`Could not read ${file.name}. Password-protected PDFs are not supported.`)
    }
  }

  const bytes = await merged.save()
  return pdfBlob(bytes)
}

async function imageBytes(file: File): Promise<{ kind: 'png' | 'jpg'; data: ArrayBuffer }> {
  assertFileSize(file)
  if (file.type === 'image/png') return { kind: 'png', data: await file.arrayBuffer() }
  if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
    return { kind: 'jpg', data: await file.arrayBuffer() }
  }

  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error(`Could not read ${file.name}.`)
  context.drawImage(bitmap, 0, 0)
  bitmap.close()
  const blob = await canvasToBlob(canvas, 'image/png')
  return { kind: 'png', data: await blob.arrayBuffer() }
}

export async function imagesToPdf(files: File[], pageMode: ImagePdfPageMode): Promise<Blob> {
  if (files.length === 0) throw new Error('Choose at least one image.')
  const pdf = await PDFDocument.create()

  for (const file of files) {
    const image = await imageBytes(file)
    const embedded = image.kind === 'png' ? await pdf.embedPng(image.data) : await pdf.embedJpg(image.data)

    if (pageMode === 'fit') {
      const page = pdf.addPage([embedded.width, embedded.height])
      page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height })
      continue
    }

    const pageWidth = 595.28
    const pageHeight = 841.89
    const margin = 36
    const maxWidth = pageWidth - margin * 2
    const maxHeight = pageHeight - margin * 2
    const scale = Math.min(maxWidth / embedded.width, maxHeight / embedded.height)
    const width = embedded.width * scale
    const height = embedded.height * scale
    const page = pdf.addPage([pageWidth, pageHeight])
    page.drawImage(embedded, {
      x: (pageWidth - width) / 2,
      y: (pageHeight - height) / 2,
      width,
      height,
    })
  }

  const bytes = await pdf.save()
  return pdfBlob(bytes)
}

export async function pdfToImages(file: File, format: PdfImageFormat): Promise<{ name: string; blob: Blob }[]> {
  const pdf = await readPdf(file)
  const base = fileBaseName(file.name, 'page')
  const mime = format === 'png' ? 'image/png' : 'image/jpeg'
  const extension = format === 'png' ? 'png' : 'jpg'
  const images: { name: string; blob: Blob }[] = []

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber)
    const viewport = page.getViewport({ scale: 2 })
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    await page.render({ canvas, viewport }).promise
    const blob = await canvasToBlob(canvas, mime, format === 'jpeg' ? 0.92 : undefined)
    images.push({
      name: pdf.numPages === 1 ? `${base}.${extension}` : `${base}-page-${pageNumber}.${extension}`,
      blob,
    })
    page.cleanup()
  }

  await pdf.cleanup()
  return images
}

export async function imagesToDownload(images: { name: string; blob: Blob }[], zipName: string): Promise<{ blob: Blob; name: string }> {
  if (images.length === 1) return { blob: images[0].blob, name: images[0].name }
  const zip = new JSZip()
  for (const image of images) zip.file(image.name, image.blob)
  return { blob: await zip.generateAsync({ type: 'blob' }), name: zipName }
}

export async function renderPdfPreviews(
  file: File,
  options: { maxPages?: number; scale?: number } = {},
): Promise<{ pageCount: number; blobs: Blob[] }> {
  const pdf = await readPdf(file)
  const maxPages = Math.min(pdf.numPages, options.maxPages ?? pdf.numPages)
  const scale = options.scale ?? 1
  const blobs: Blob[] = []

  try {
    for (let pageNumber = 1; pageNumber <= maxPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber)
      const viewport = page.getViewport({ scale })
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.ceil(viewport.width))
      canvas.height = Math.max(1, Math.ceil(viewport.height))
      await page.render({ canvas, viewport }).promise
      blobs.push(await canvasToBlob(canvas, 'image/png'))
      page.cleanup()
    }
    return { pageCount: pdf.numPages, blobs }
  } finally {
    await pdf.cleanup()
  }
}

export async function wordToHtml(file: File): Promise<string> {
  assertFileSize(file)
  if (!file.name.toLowerCase().endsWith('.docx')) {
    throw new Error('Choose a .docx Word file. Older .doc files are not supported.')
  }
  const mammoth = (await import('mammoth')).default
  const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() })
  return sanitizePreviewHtml(result.value || '<p></p>')
}

function sanitizePreviewHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?(iframe|object|embed|link|meta|base)[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
}

function lineFromItems(items: { str: string; x: number }[]): string {
  return items
    .sort((left, right) => left.x - right.x)
    .map((item) => item.str)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export async function pdfToDocx(file: File): Promise<Blob> {
  const pdf = await readPdf(file)
  const children: Paragraph[] = []

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber)
    const content = await page.getTextContent()
    const rows = new Map<number, { str: string; x: number }[]>()

    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue
      const y = Math.round(item.transform[5] ?? 0)
      const current = rows.get(y) ?? []
      current.push({ str: item.str, x: item.transform[4] ?? 0 })
      rows.set(y, current)
    }

    const lines = [...rows.entries()]
      .sort((left, right) => right[0] - left[0])
      .map(([, items]) => lineFromItems(items))
      .filter(Boolean)

    if (pdf.numPages > 1) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: `Page ${pageNumber}`, bold: true })],
          spacing: { before: pageNumber === 1 ? 0 : 360, after: 160 },
        }),
      )
    }

    if (lines.length === 0) {
      children.push(new Paragraph({ children: [new TextRun({ text: '(No extractable text on this page.)', italics: true })] }))
    } else {
      for (const line of lines) {
        children.push(new Paragraph({ children: [new TextRun(line)], spacing: { after: 80 } }))
      }
    }

    page.cleanup()
  }

  await pdf.cleanup()
  const document = new Document({
    sections: [{ children }],
  })
  return Packer.toBlob(document)
}

export async function wordToPdf(file: File): Promise<Blob> {
  assertFileSize(file)
  if (!file.name.toLowerCase().endsWith('.docx')) {
    throw new Error('Choose a .docx Word file. Older .doc files are not supported.')
  }

  const mammoth = (await import('mammoth')).default
  const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() })
  const host = document.createElement('div')
  host.setAttribute('data-word-pdf', 'true')
  host.style.cssText =
    'position:fixed;left:-12000px;top:0;width:794px;padding:48px 56px;background:#ffffff;color:#1c1915;font:16px/1.55 Georgia,serif;'
  host.innerHTML = `<style>
    [data-word-pdf] h1,[data-word-pdf] h2,[data-word-pdf] h3 { font-family: Georgia, serif; line-height: 1.25; margin: 0 0 12px; }
    [data-word-pdf] p { margin: 0 0 10px; }
    [data-word-pdf] ul,[data-word-pdf] ol { margin: 0 0 10px 22px; }
    [data-word-pdf] table { border-collapse: collapse; width: 100%; margin: 0 0 12px; }
    [data-word-pdf] td,[data-word-pdf] th { border: 1px solid #d6d0c6; padding: 6px 8px; }
    [data-word-pdf] img { max-width: 100%; height: auto; }
  </style>${result.value || '<p></p>'}`
  document.body.appendChild(host)

  try {
    const { jsPDF } = await import('jspdf')
    const html2canvas = (await import('html2canvas')).default
    ;(globalThis as typeof globalThis & { html2canvas?: typeof html2canvas }).html2canvas = html2canvas
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' })
    await pdf.html(host, {
      autoPaging: 'text',
      margin: [36, 36, 36, 36],
      width: 523,
      windowWidth: 794,
    })
    return pdf.output('blob')
  } finally {
    host.remove()
  }
}

export async function createSamplePdf(title: string, lines: string[]): Promise<File> {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([595.28, 841.89])
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  page.drawText(title, { x: 56, y: 760, size: 22, font: bold, color: rgb(0.06, 0.43, 0.39) })
  lines.forEach((line, index) => {
    page.drawText(line, { x: 56, y: 710 - index * 24, size: 13, font, color: rgb(0.17, 0.16, 0.14) })
  })
  const bytes = await pdf.save()
  return new File([Uint8Array.from(bytes)], `${fileBaseName(title, 'sample')}.pdf`, { type: 'application/pdf' })
}

function pdfBlob(bytes: Uint8Array): Blob {
  return new Blob([Uint8Array.from(bytes)], { type: 'application/pdf' })
}

export async function createSampleDocx(): Promise<File> {
  const document = new Document({
    sections: [
      {
        children: [
          new Paragraph({ children: [new TextRun({ text: 'Daily Coding Mate', bold: true, size: 36 })] }),
          new Paragraph({ children: [new TextRun('This sample Word file was created in the browser.')] }),
          new Paragraph({ children: [new TextRun('Convert it to PDF without uploading the document.')] }),
        ],
      },
    ],
  })
  const blob = await Packer.toBlob(document)
  return new File([blob], 'sample.docx', {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  })
}

export async function createSampleImage(label: string, color: string): Promise<File> {
  const canvas = document.createElement('canvas')
  canvas.width = 800
  canvas.height = 500
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Could not create a sample image.')
  context.fillStyle = color
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#f4fffc'
  context.font = 'bold 42px sans-serif'
  context.fillText(label, 48, 270)
  const blob = await canvasToBlob(canvas, 'image/png')
  return new File([blob], `${fileBaseName(label, 'image')}.png`, { type: 'image/png' })
}
