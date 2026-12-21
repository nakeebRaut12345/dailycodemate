import { useEffect, useMemo, useRef, useState } from 'react'
import { applyTheme, readTheme, type Theme } from './lib/theme'
import { Toaster } from './Toaster'
import { inputClass } from './ui'
import { ImageCropper } from './tools/ImageCropper'
import { JsonCompare } from './tools/JsonCompare'
import { JsonFormatter } from './tools/JsonFormatter'
import { JsonToExcel } from './tools/JsonToExcel'
import { JwtDecoder } from './tools/JwtDecoder'
import { PasswordAnalyzer } from './tools/PasswordAnalyzer'
import { QrGenerator } from './tools/QrGenerator'
import { RegexTool } from './tools/RegexTool'
import { SqlFormatter } from './tools/SqlFormatter'
import { Stopwatch } from './tools/Stopwatch'
import { TextCompare } from './tools/TextCompare'
import { TextFormatter } from './tools/TextFormatter'
import { UuidCreator } from './tools/UuidCreator'

const toolGroups = ['JSON', 'Text', 'Code', 'Generate', 'Other'] as const

const tools = [
  {
    id: 'json',
    name: 'JSON formatter',
    blurb: 'Pretty-print, minify, and validate JSON',
    group: 'JSON',
  },
  {
    id: 'diff',
    name: 'JSON diff',
    blurb: 'Compare two JSON values',
    group: 'JSON',
  },
  {
    id: 'excel',
    name: 'JSON ↔ Excel',
    blurb: 'Turn JSON into a spreadsheet, or a spreadsheet into JSON',
    group: 'JSON',
  },
  {
    id: 'format',
    name: 'Text formatter',
    blurb: 'Change case, clean lines, and rewrite lists',
    group: 'Text',
  },
  {
    id: 'text',
    name: 'Text diff',
    blurb: 'Compare two blocks of text',
    group: 'Text',
  },
  {
    id: 'regex',
    name: 'Regex',
    blurb: 'Test a pattern or read what it matches',
    group: 'Text',
  },
  {
    id: 'sql',
    name: 'SQL formatter',
    blurb: 'Pretty-print SQL queries',
    group: 'Code',
  },
  {
    id: 'jwt',
    name: 'JWT',
    blurb: 'Decode a token or create an HMAC-signed one',
    group: 'Code',
  },
  {
    id: 'uuid',
    name: 'UUID creator',
    blurb: 'Generate UUID v4 and v7 values',
    group: 'Generate',
  },
  {
    id: 'password',
    name: 'Password',
    blurb: 'Check how strong a password is',
    group: 'Generate',
  },
  {
    id: 'qr',
    name: 'QR code',
    blurb: 'Turn text or a URL into a QR code',
    group: 'Generate',
  },
  {
    id: 'crop',
    name: 'Image crop',
    blurb: 'Crop, rotate, straighten, resize, and compress a photo',
    group: 'Other',
  },
  {
    id: 'timer',
    name: 'Stopwatch',
    blurb: 'Time an interval with laps',
    group: 'Other',
  },
] as const

const panels = {
  json: JsonFormatter,
  diff: JsonCompare,
  text: TextCompare,
  format: TextFormatter,
  excel: JsonToExcel,
  sql: SqlFormatter,
  jwt: JwtDecoder,
  regex: RegexTool,
  uuid: UuidCreator,
  password: PasswordAnalyzer,
  qr: QrGenerator,
  crop: ImageCropper,
  timer: Stopwatch,
} as const

type ToolId = (typeof tools)[number]['id']
type Tool = (typeof tools)[number]

const sortedTools = [...tools].sort((left, right) => left.name.localeCompare(right.name))

const RECENT_KEY = 'codetools-recent'
const RECENT_LIMIT = 5

function readTool(): ToolId {
  const hash = window.location.hash.replace('#', '')
  return tools.some((tool) => tool.id === hash) ? (hash as ToolId) : 'json'
}

function isToolId(value: unknown): value is ToolId {
  return typeof value === 'string' && tools.some((tool) => tool.id === value)
}

function readRecent(): ToolId[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isToolId).slice(0, RECENT_LIMIT)
  } catch {
    return []
  }
}

function rememberTool(id: ToolId, current: ToolId[]): ToolId[] {
  return [id, ...current.filter((item) => item !== id)].slice(0, RECENT_LIMIT)
}

function saveRecent(ids: ToolId[]): ToolId[] {
  localStorage.setItem(RECENT_KEY, JSON.stringify(ids))
  return ids
}

function App() {
  const [toolId, setToolId] = useState<ToolId>(readTool)
  const [query, setQuery] = useState('')
  const [recentIds, setRecentIds] = useState<ToolId[]>(() => saveRecent(rememberTool(readTool(), readRecent())))
  const [theme, setTheme] = useState<Theme>(readTheme)
  const [searchOpen, setSearchOpen] = useState(false)
  const [openGroups, setOpenGroups] = useState<string[]>(() => {
    const first = toolGroups[0]
    const current = tools.find((tool) => tool.id === readTool()) ?? tools[0]
    return current.group === first ? [first] : [first, current.group]
  })
  const searchRef = useRef<HTMLDivElement>(null)
  const active = tools.find((tool) => tool.id === toolId) ?? tools[0]
  const searching = query.trim().length > 0
  const visibleTools = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return sortedTools
    return sortedTools.filter((tool) =>
      `${tool.name} ${tool.blurb} ${tool.id} ${tool.group}`.toLowerCase().includes(needle),
    )
  }, [query])
  const visibleGroups = useMemo(() => {
    return toolGroups
      .map((group) => ({
        group,
        tools: visibleTools.filter((tool) => tool.group === group),
      }))
      .filter((entry) => entry.tools.length > 0)
  }, [visibleTools])
  const recentTools = recentIds
    .filter((id) => id !== toolId)
    .map((id) => tools.find((tool) => tool.id === id))
    .filter((tool) => tool !== undefined)
    .slice(0, 4)
  const suggestions = visibleTools

  useEffect(() => {
    setOpenGroups((current) => (current.includes(active.group) ? current : [...current, active.group]))
  }, [active.group])

  useEffect(() => {
    const onHashChange = () => {
      const id = readTool()
      setToolId(id)
      setRecentIds((current) => saveRecent(rememberTool(id, current)))
      window.scrollTo({ top: 0, left: 0 })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    if (!searchOpen) return
    function closeIfOutside(event: PointerEvent) {
      const target = event.target
      if (target instanceof Node && searchRef.current?.contains(target)) return
      setSearchOpen(false)
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setSearchOpen(false)
    }
    document.addEventListener('pointerdown', closeIfOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeIfOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [searchOpen])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    setTheme(next)
  }

  function openTool(id: ToolId) {
    const next = tools.find((tool) => tool.id === id)
    setToolId(id)
    setRecentIds((current) => saveRecent(rememberTool(id, current)))
    if (next) {
      setOpenGroups((current) => (current.includes(next.group) ? current : [...current, next.group]))
    }
    window.history.replaceState(null, '', `#${id}`)
    window.scrollTo({ top: 0, left: 0 })
    setQuery('')
    setSearchOpen(false)
  }

  function toggleGroup(group: string) {
    setOpenGroups((current) =>
      current.includes(group) ? current.filter((item) => item !== group) : [...current, group],
    )
  }

  const Panel = panels[toolId] ?? JsonFormatter

  return (
    <div className="flex min-h-svh flex-col bg-paper font-sans text-body antialiased">
      <header className="border-b border-line bg-panel px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent font-mono text-sm font-bold text-accent-fg shadow-[0_0_0_3px_var(--accent-soft)]"
              aria-hidden="true"
            >
              {'{ }'}
            </span>
            <div className="min-w-0">
              <p className="text-[18px] leading-tight font-extrabold tracking-tight sm:text-[22px] md:text-[26px]" aria-label="Daily Coding Mate">
                <span className="text-accent">Daily Coding</span>{' '}
                <span className="text-ink">Mate</span>
              </p>
              <p className="mt-1 text-[13px] text-pretty text-muted">Developer utilities that stay in the browser</p>
            </div>
            <div className="ml-auto md:hidden">
              <ThemeToggle theme={theme} onToggle={toggleTheme} compact />
            </div>
          </div>
          <div className="ml-auto hidden items-center gap-3 md:flex">
            <span className="max-w-sm text-right text-base font-semibold tracking-tight text-ink">
              EMI, age & GST calculators, text and image tools
            </span>
            <a
              className="promo-link inline-flex shrink-0 items-center gap-2 rounded-full bg-promo px-5 py-2.5 text-base font-extrabold text-promo-ink shadow-[0_0_0_4px_rgb(244_193_77_/_0.38)] outline-none hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-promo"
              href="https://dailyusemate.com"
              target="_blank"
              rel="noreferrer"
            >
              dailyusemate.com
              <span aria-hidden="true">→</span>
            </a>
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </div>
      </header>
      <div className="border-b border-accent/40 bg-[linear-gradient(90deg,var(--accent),color-mix(in_srgb,var(--accent)_70%,#1aa392))] px-4 py-3 text-accent-fg sm:px-6 md:hidden">
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <span className="text-center text-base font-semibold tracking-tight sm:text-lg">
            EMI, age & GST calculators, text and image tools
          </span>
          <a
            className="promo-link inline-flex items-center gap-2 rounded-full bg-promo px-5 py-2.5 text-base font-extrabold text-promo-ink shadow-[0_0_0_4px_rgb(244_193_77_/_0.38)] outline-none hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-promo"
            href="https://dailyusemate.com"
            target="_blank"
            rel="noreferrer"
          >
            dailyusemate.com
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[280px_1fr]">
        <nav
          className="grid grid-cols-2 gap-2 border-b border-line bg-panel p-3 md:flex md:flex-col md:border-r md:border-b-0 md:p-4"
          aria-label="Developer tools"
        >
          <div
            ref={searchRef}
            className="relative col-span-2 md:mb-1 md:w-full"
            onFocus={() => setSearchOpen(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setSearchOpen(false)
            }}
          >
            <label className="block">
              <span className="sr-only">Search utilities</span>
              <input
                className={inputClass}
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setSearchOpen(true)
                }}
                onClick={() => setSearchOpen(true)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setSearchOpen(false)
                    event.currentTarget.blur()
                  }
                  if (event.key === 'Enter' && suggestions[0]) {
                    event.preventDefault()
                    openTool(suggestions[0].id)
                  }
                }}
                placeholder="Search utilities"
                aria-label="Search utilities"
                aria-expanded={searchOpen}
                aria-controls="utility-suggestions"
                autoComplete="off"
              />
            </label>
            {searchOpen ? (
              <ul
                id="utility-suggestions"
                className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-line bg-panel p-1 shadow-lg"
                role="listbox"
              >
                {suggestions.length === 0 ? (
                  <li className="px-3 py-2 text-sm text-muted">No utilities match that search.</li>
                ) : (
                  suggestions.map((tool) => (
                    <li key={tool.id}>
                      <button
                        type="button"
                        className="flex w-full cursor-pointer flex-col items-start rounded-lg px-3 py-2 text-left text-ink outline-none hover:bg-accent-soft focus-visible:bg-accent-soft"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => openTool(tool.id)}
                      >
                        <span className="text-sm font-medium">{tool.name}</span>
                        <small className="text-[12px] text-muted">{tool.blurb}</small>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            ) : null}
          </div>
          {!query.trim() && recentTools.length > 0 ? (
            <div className="col-span-2 md:mb-2 md:w-full">
              <p className="mb-2 px-1 text-[12px] font-semibold tracking-wide text-muted uppercase">Recent</p>
              <div className="grid grid-cols-2 gap-1.5">
                {recentTools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    className="min-h-9 cursor-pointer truncate rounded-lg border border-line bg-paper px-2.5 text-left text-sm text-ink outline-none hover:border-accent/45 hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    onClick={() => openTool(tool.id)}
                  >
                    {tool.name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {visibleGroups.map(({ group, tools: groupTools }) => {
            const expanded = searching || openGroups.includes(group)
            return (
              <section
                key={group}
                className="col-span-2 overflow-hidden rounded-xl border border-line bg-panel md:mb-2 md:w-full"
                aria-label={group}
              >
                <button
                  type="button"
                  className="flex min-h-11 w-full cursor-pointer items-center justify-between bg-group px-3 py-2.5 text-left outline-none hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent md:min-h-10"
                  aria-expanded={expanded}
                  onClick={() => toggleGroup(group)}
                >
                  <span className="text-sm font-bold tracking-tight text-ink">{group}</span>
                  <span
                    className="grid size-6 place-items-center rounded-full bg-panel text-xs font-bold text-accent"
                    aria-hidden="true"
                  >
                    {expanded ? '▾' : '▸'}
                  </span>
                </button>
                {expanded ? (
                  <div className="grid grid-cols-2 gap-2 border-t border-line p-2 md:flex md:flex-col">
                    {groupTools.map((tool) => (
                      <ToolNavButton
                        key={tool.id}
                        tool={tool}
                        selected={tool.id === toolId}
                        onOpen={openTool}
                      />
                    ))}
                  </div>
                ) : null}
              </section>
            )
          })}
          {visibleTools.length === 0 ? (
            <p className="col-span-2 px-1 py-2 text-sm text-muted md:col-span-1">No utilities match that search.</p>
          ) : null}
        </nav>

        <main className="relative min-w-0 px-4 py-4 sm:px-6 sm:py-5 md:px-8 md:pt-7 md:pb-10" id="tool-panel">
          <div className="mb-5">
            <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[32px]">{active.name}</h1>
            <p className="mt-1 text-muted">{active.blurb}</p>
          </div>
          <Panel />
        </main>
      </div>
      <Toaster />
    </div>
  )
}

function ToolNavButton({
  tool,
  selected,
  onOpen,
}: {
  tool: Tool
  selected: boolean
  onOpen: (id: ToolId) => void
}) {
  return (
    <button
      type="button"
      className={`flex min-h-11 min-w-0 cursor-pointer flex-col items-start gap-0.5 rounded-lg border-l-4 px-3 py-2 text-left text-ink outline-none hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:w-full ${
        selected ? 'border-accent bg-accent-soft' : 'border-transparent bg-paper'
      }`}
      aria-current={selected ? 'page' : undefined}
      onClick={() => onOpen(tool.id)}
    >
      <span className="text-sm font-medium md:text-base">{tool.name}</span>
      <small className="line-clamp-2 text-[12px] leading-snug text-muted md:line-clamp-none md:text-[12.5px]">
        {tool.blurb}
      </small>
    </button>
  )
}

function ThemeToggle({
  theme,
  onToggle,
  compact = false,
}: {
  theme: Theme
  onToggle: () => void
  compact?: boolean
}) {
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg px-1 text-sm font-semibold text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-9"
      onClick={onToggle}
    >
      <span className={compact ? 'sr-only' : undefined}>Dark mode</span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${dark ? 'bg-accent' : 'bg-line'}`}
        aria-hidden="true"
      >
        <span
          className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-panel shadow-sm transition-transform ${dark ? 'translate-x-5' : ''}`}
        />
      </span>
    </button>
  )
}

export default App
