export const SITE_URL = 'https://code.dailyusemate.com'
export const SITE_NAME = 'Daily Coding Mate'
export const SITE_TAGLINE = 'Developer utilities that stay in the browser'
export const SITE_TITLE = 'Free Online Development Tools | Daily Coding Mate'
export const SITE_DESCRIPTION =
  'Free online tools for JSON formatter, word counter, find and replace, unit converter, PDF merger, Word to PDF, PDF to Word, image to PDF, PDF to image, focus timer, JSON web token, SQL formatter, regex tester, UUID generator, QR code, image crop, text diff, and more. Runs in your browser with no upload.'
export const OG_IMAGE_PATH = '/og-image.png'

export const toolGroups = ['Daily use', 'JSON', 'Text', 'Code', 'Generate', 'PDF'] as const

const appKeywords = [
  'daily coding mate',
  'daily codingmate',
  'coding mate',
  'dailyusemate',
  'developer tools',
  'online developer tools',
  'free developer tools',
  'browser developer tools',
  'coding tools',
  'programming tools',
  'web developer tools',
  'online coding tools',
  'json tools',
  'text tools',
  'code tools',
  'image tools',
  'client side tools',
  'no upload tools',
  'privacy developer tools',
  'offline developer tools',
] as const

export const tools = [
  {
    id: 'json',
    slug: 'json-formatter',
    name: 'JSON formatter',
    blurb: 'Pretty-print, minify, and validate JSON',
    seoTitle: 'JSON Formatter & Validator',
    description:
      'Pretty-print, minify, and validate JSON in your browser. Catch syntax errors, copy formatted output, and keep payloads on your device.',
    keywords: [
      'json',
      'json formatter',
      'json format',
      'json web',
      'json beautifier',
      'json beautify',
      'json pretty print',
      'json prettyprint',
      'json minifier',
      'json minify',
      'json validator',
      'json validate',
      'json parser',
      'json viewer',
      'json lint',
      'format json',
      'beautify json',
      'minify json',
      'validate json',
      'pretty json',
      'json online',
      'online json formatter',
      'json formatter online',
    ],
    group: 'JSON',
  },
  {
    id: 'diff',
    slug: 'json-diff',
    name: 'JSON diff',
    blurb: 'Compare two JSON values',
    seoTitle: 'JSON Diff & Compare',
    description:
      'Compare two JSON values and see added, removed, and changed fields. Review API or config differences locally in your browser.',
    keywords: [
      'json diff',
      'json compare',
      'json comparison',
      'compare json',
      'json difference',
      'json checker',
      'diff json',
      'json delta',
      'json object compare',
      'compare two json',
      'online json diff',
    ],
    group: 'JSON',
  },
  {
    id: 'excel',
    slug: 'json-to-excel',
    name: 'JSON ↔ Excel',
    blurb: 'Turn JSON into a spreadsheet, or a spreadsheet into JSON',
    seoTitle: 'JSON to Excel Converter',
    description:
      'Convert JSON to a spreadsheet or turn Excel data into JSON. Files stay on your device while you convert and download the result.',
    keywords: [
      'json to excel',
      'excel to json',
      'json excel',
      'json xlsx',
      'xlsx to json',
      'json converter',
      'json spreadsheet',
      'convert json to excel',
      'convert excel to json',
      'json to spreadsheet',
      'spreadsheet to json',
      'excel json converter',
    ],
    group: 'JSON',
  },
  {
    id: 'format',
    slug: 'text-formatter',
    name: 'Text formatter',
    blurb: 'Change case, clean lines, and rewrite lists',
    seoTitle: 'Text Case Converter & Formatter',
    description:
      'Change letter case, clean lines, sort text, and rewrite lists in your browser. Fast text cleanup with nothing uploaded to a server.',
    keywords: [
      'text formatter',
      'text format',
      'case converter',
      'change case',
      'uppercase',
      'lowercase',
      'title case',
      'sentence case',
      'camelcase',
      'camel case',
      'pascalcase',
      'pascal case',
      'snake case',
      'kebab case',
      'constant case',
      'text cleaner',
      'sort lines',
      'unique lines',
      'comma separated',
      'text tools',
      'online text formatter',
    ],
    group: 'Text',
  },
  {
    id: 'words',
    slug: 'word-counter',
    name: 'Word counter',
    blurb: 'Count words, characters, sentences, and reading time',
    seoTitle: 'Word & Character Counter',
    description:
      'Count words, characters, sentences, paragraphs, and reading time as you type. A private in-browser word counter for essays, captions, and drafts.',
    keywords: [
      'word counter',
      'word count',
      'character counter',
      'character count',
      'letter count',
      'sentence counter',
      'paragraph counter',
      'reading time',
      'online word counter',
      'count words',
      'words in text',
    ],
    group: 'Text',
  },
  {
    id: 'replace',
    slug: 'find-and-replace',
    name: 'Find and replace',
    blurb: 'Find text and replace every match',
    seoTitle: 'Find and Replace Text',
    description:
      'Find text and replace every match in your browser. Match case, whole words, or a regular expression without uploading the document.',
    keywords: [
      'find and replace',
      'find replace',
      'replace text',
      'search and replace',
      'text replace',
      'replace all',
      'online find and replace',
      'find and replace online',
    ],
    group: 'Text',
  },
  {
    id: 'text',
    slug: 'text-diff',
    name: 'Text diff',
    blurb: 'Compare two blocks of text',
    seoTitle: 'Text Diff Checker',
    description:
      'Compare two blocks of text and highlight line-by-line differences. A private in-browser text compare tool for drafts, logs, and code.',
    keywords: [
      'text diff',
      'text compare',
      'compare text',
      'diff checker',
      'text comparison',
      'difference checker',
      'compare two texts',
      'online diff',
      'text difference',
      'line diff',
      'diff two texts',
    ],
    group: 'Text',
  },
  {
    id: 'regex',
    slug: 'regex-tester',
    name: 'Regex',
    blurb: 'Test a pattern or read what it matches',
    seoTitle: 'Regex Tester',
    description:
      'Test a JavaScript regular expression, inspect matches, and read what the pattern does. Debug regex locally without sending your text away.',
    keywords: [
      'regex',
      'regexp',
      'regular expression',
      'regex tester',
      'regex test',
      'regex checker',
      'javascript regex',
      'js regex',
      'pattern matcher',
      'regex online',
      'online regex tester',
      'regex matcher',
      'regex debugger',
    ],
    group: 'Text',
  },
  {
    id: 'sql',
    slug: 'sql-formatter',
    name: 'SQL formatter',
    blurb: 'Pretty-print SQL queries',
    seoTitle: 'SQL Formatter',
    description:
      'Pretty-print SQL queries with dialect, indent, and keyword case options. Format SQL in your browser and copy a readable query.',
    keywords: [
      'sql',
      'sql formatter',
      'sql format',
      'sql beautifier',
      'sql pretty print',
      'format sql',
      'pretty sql',
      'mysql formatter',
      'postgresql formatter',
      'sqlite formatter',
      'sql server formatter',
      'mariadb formatter',
      'online sql formatter',
      'sql query formatter',
    ],
    group: 'Code',
  },
  {
    id: 'jwt',
    slug: 'jwt-decoder',
    name: 'JWT',
    blurb: 'Decode a token or create an HMAC-signed one',
    seoTitle: 'JWT Decoder & Encoder',
    description:
      'Decode a JSON Web Token or create an HMAC-signed JWT. Inspect the header, payload, and expiry times locally in your browser.',
    keywords: [
      'jwt',
      'json web',
      'json web token',
      'jwt decoder',
      'jwt decode',
      'jwt encoder',
      'jwt encode',
      'jwt generator',
      'jwt creator',
      'decode jwt',
      'encode jwt',
      'hmac jwt',
      'bearer token',
      'token decoder',
      'jwt parser',
      'online jwt decoder',
      'json token',
    ],
    group: 'Code',
  },
  {
    id: 'uuid',
    slug: 'uuid-generator',
    name: 'UUID creator',
    blurb: 'Generate UUID v4 and v7 values',
    seoTitle: 'UUID Generator v4 & v7',
    description:
      'Generate UUID v4 and time-ordered UUID v7 values in bulk. Copy identifiers instantly from a free in-browser UUID generator.',
    keywords: [
      'uuid',
      'uuid generator',
      'uuid creator',
      'guid',
      'guid generator',
      'uuid v4',
      'uuid v7',
      'generate uuid',
      'unique id',
      'unique identifier',
      'online uuid generator',
      'random uuid',
      'uuid maker',
    ],
    group: 'Generate',
  },
  {
    id: 'password',
    slug: 'password-strength',
    name: 'Password',
    blurb: 'Check how strong a password is',
    seoTitle: 'Password Strength Checker',
    description:
      'Check how strong a password is before you use it. The analysis stays in your browser and the password is not sent to a server.',
    keywords: [
      'password',
      'password strength',
      'password checker',
      'password strength checker',
      'password meter',
      'strong password',
      'password analyzer',
      'password tester',
      'check password strength',
      'online password checker',
    ],
    group: 'Generate',
  },
  {
    id: 'qr',
    slug: 'qr-code-generator',
    name: 'QR code',
    blurb: 'Turn text or a URL into a QR code',
    seoTitle: 'QR Code Generator',
    description:
      'Turn text or a URL into a QR code you can download. Generate QR codes locally in your browser with adjustable size and error correction.',
    keywords: [
      'qr',
      'qr code',
      'qr code generator',
      'qr generator',
      'generate qr code',
      'url qr code',
      'text to qr',
      'qr maker',
      'online qr code generator',
      'free qr code generator',
      'qr code maker',
    ],
    group: 'Generate',
  },
  {
    id: 'merge',
    slug: 'pdf-merger',
    name: 'PDF merger',
    blurb: 'Combine two or more PDF files into one',
    seoTitle: 'Merge PDF Files Online',
    description:
      'Merge two or more PDF files into one document in your browser. Arrange the order, download the combined PDF, and keep files on your device.',
    keywords: [
      'pdf merger',
      'merge pdf',
      'combine pdf',
      'join pdf',
      'pdf combiner',
      'merge pdf files',
      'online pdf merger',
      'combine pdf files',
    ],
    group: 'PDF',
  },
  {
    id: 'wordpdf',
    slug: 'word-to-pdf',
    name: 'Word to PDF',
    blurb: 'Convert a .docx file to PDF',
    seoTitle: 'Word to PDF Converter',
    description:
      'Convert a Word .docx file to PDF in your browser. Keep the document on your device and download the PDF when it is ready.',
    keywords: [
      'word to pdf',
      'docx to pdf',
      'convert word to pdf',
      'word to pdf converter',
      'doc to pdf',
      'online word to pdf',
    ],
    group: 'PDF',
  },
  {
    id: 'pdfword',
    slug: 'pdf-to-word',
    name: 'PDF to Word',
    blurb: 'Extract PDF text into a .docx file',
    seoTitle: 'PDF to Word Converter',
    description:
      'Convert a PDF to a Word .docx file in your browser. Extract the text, download the document, and keep the file on your device.',
    keywords: [
      'pdf to word',
      'pdf to docx',
      'convert pdf to word',
      'pdf to word converter',
      'pdf to doc',
      'online pdf to word',
    ],
    group: 'PDF',
  },
  {
    id: 'imgpdf',
    slug: 'image-to-pdf',
    name: 'Image to PDF',
    blurb: 'Turn photos into a PDF document',
    seoTitle: 'Image to PDF Converter',
    description:
      'Convert JPG, PNG, or WebP images into a PDF in your browser. Arrange the pages, download the file, and keep photos on your device.',
    keywords: [
      'image to pdf',
      'jpg to pdf',
      'png to pdf',
      'photo to pdf',
      'picture to pdf',
      'convert image to pdf',
      'images to pdf',
    ],
    group: 'PDF',
  },
  {
    id: 'pdfimg',
    slug: 'pdf-to-image',
    name: 'PDF to image',
    blurb: 'Save PDF pages as PNG or JPEG images',
    seoTitle: 'PDF to Image Converter',
    description:
      'Convert PDF pages to PNG or JPEG images in your browser. Download one image or a ZIP of every page without uploading the file.',
    keywords: [
      'pdf to image',
      'pdf to jpg',
      'pdf to png',
      'pdf to jpeg',
      'convert pdf to image',
      'pdf page to image',
      'online pdf to jpg',
    ],
    group: 'PDF',
  },
  {
    id: 'crop',
    slug: 'image-crop',
    name: 'Image crop',
    blurb: 'Crop, rotate, straighten, resize, and compress a photo',
    seoTitle: 'Crop, Rotate & Compress Images',
    description:
      'Crop, rotate, straighten, resize, and compress a photo in the browser. Edit images locally and download the result without uploading files.',
    keywords: [
      'image crop',
      'crop',
      'crop image',
      'photo crop',
      'image cropper',
      'crop photo',
      'crop picture',
      'rotate image',
      'image rotate',
      'straighten image',
      'resize image',
      'image resize',
      'compress image',
      'image compress',
      'image compressor',
      'photo editor',
      'image editor',
      'perspective crop',
      'crop rotate',
      'jpeg',
      'png',
      'webp',
      'online image crop',
      'free image cropper',
    ],
    group: 'Daily use',
  },
  {
    id: 'units',
    slug: 'unit-converter',
    name: 'Unit converter',
    blurb: 'Convert length, mass, temperature, volume, and more',
    seoTitle: 'Online Unit Converter',
    description:
      'Convert length, mass, temperature, volume, area, speed, time, and data size in your browser. Switch units instantly with no upload.',
    keywords: [
      'unit converter',
      'unit conversion',
      'length converter',
      'weight converter',
      'temperature converter',
      'celsius to fahrenheit',
      'kg to lb',
      'cm to inches',
      'metric converter',
      'online unit converter',
      'measurement converter',
    ],
    group: 'Daily use',
  },
  {
    id: 'timer',
    slug: 'stopwatch',
    name: 'Stopwatch',
    blurb: 'Time an interval with laps',
    seoTitle: 'Online Stopwatch with Laps',
    description:
      'Time an interval and record laps with a simple online stopwatch. Runs in your browser with no account and no install.',
    keywords: [
      'stopwatch',
      'online stopwatch',
      'timer',
      'lap timer',
      'stop watch',
      'interval timer',
      'online timer',
      'lap stopwatch',
      'free stopwatch',
    ],
    group: 'Daily use',
  },
  {
    id: 'pomodoro',
    slug: 'focus-timer',
    name: 'Focus timer',
    blurb: 'Work timer with rest alerts',
    seoTitle: 'Focus Timer Online',
    description:
      'Run a focus timer in your browser. Work, rest, and long breaks beep and can say when it is time for rest or time to focus.',
    keywords: [
      'focus timer',
      'work timer',
      'study timer',
      'break timer',
      'rest timer',
      'productivity timer',
      'pomodoro',
      'pomodoro timer',
      'pomodoro technique',
      'online pomodoro',
      'pomodoro clock',
    ],
    group: 'Daily use',
  },
] as const

export type ToolId = (typeof tools)[number]['id']
export type Tool = (typeof tools)[number]
export type ToolGroup = (typeof toolGroups)[number]

function uniqueKeywords(values: readonly string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const value of values) {
    const keyword = value.trim()
    const key = keyword.toLowerCase()
    if (!keyword || seen.has(key)) continue
    seen.add(key)
    result.push(keyword)
  }
  return result
}

export const SITE_KEYWORD_LIST = uniqueKeywords([
  ...appKeywords,
  ...tools.flatMap((tool) => [...tool.keywords, tool.name, tool.seoTitle, tool.slug.replaceAll('-', ' ')]),
])

export const SITE_KEYWORDS = SITE_KEYWORD_LIST.join(', ')

export type Page =
  | {
      kind: 'home'
      path: '/tools'
      title: string
      description: string
      heading: string
      keywords: string
    }
  | {
      kind: 'tool'
      path: string
      title: string
      description: string
      heading: string
      keywords: string
      tool: Tool
    }

export const homePage: Page = {
  kind: 'home',
  path: '/tools',
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  heading: 'Free online development tools',
  keywords: SITE_KEYWORDS,
}

export const sortedTools = [...tools].sort((left, right) => left.name.localeCompare(right.name))

export function isToolId(value: unknown): value is ToolId {
  return typeof value === 'string' && tools.some((tool) => tool.id === value)
}

export function toolById(id: string): Tool | undefined {
  return tools.find((tool) => tool.id === id)
}

export function toolBySlug(slug: string): Tool | undefined {
  return tools.find((tool) => tool.slug === slug)
}

export function toolPath(tool: Tool): string {
  if (tool.id === 'pomodoro') return '/'
  return `/${tool.slug}`
}

export function defaultPage(): Page {
  const tool = toolById('pomodoro')
  if (!tool) throw new Error('Focus timer tool is required')
  return pageForTool(tool)
}

export function absoluteUrl(path: string): string {
  if (path === '/') return `${SITE_URL}/`
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export function keywordsForTool(tool: Tool): string {
  return uniqueKeywords([
    ...tool.keywords,
    tool.name,
    tool.seoTitle,
    tool.slug.replaceAll('-', ' '),
    SITE_NAME,
    'developer tools',
    'online tools',
    'free online tools',
  ]).join(', ')
}

export function pageForTool(tool: Tool): Page {
  return {
    kind: 'tool',
    path: toolPath(tool),
    title: `${tool.seoTitle} | ${SITE_NAME}`,
    description: tool.description,
    heading: tool.name,
    keywords: keywordsForTool(tool),
    tool,
  }
}

export function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '')
  return trimmed === '' ? '/' : trimmed
}

export function pageFromLocation(pathname: string, hash: string): Page {
  const hashId = hash.replace(/^#/, '')
  const hashed = toolById(hashId)
  if (hashed) return pageForTool(hashed)

  const path = normalizePath(pathname)
  if (path === '/tools') return homePage
  if (path === '/' || path === '/focus-timer' || path === '/pomodoro-timer') return defaultPage()

  const slug = path.slice(1)
  const bySlug = toolBySlug(slug)
  if (bySlug) return pageForTool(bySlug)

  const byId = toolById(slug)
  if (byId) return pageForTool(byId)

  return defaultPage()
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
