import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import LightModeIcon from '@mui/icons-material/LightMode'
import MenuIcon from '@mui/icons-material/Menu'
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import {
  homePage,
  isToolId,
  pageForTool,
  pageFromLocation,
  sortedTools,
  toolById,
  toolGroups,
  toolPath,
  tools,
  type Page,
  type Tool,
  type ToolId,
} from './catalog'
import { MoreServicesMenu } from './components/MoreServicesMenu'
import { TipDownloadHost } from './components/TipDownloadHost'
import { applyTheme, readTheme, type Theme } from './lib/theme'
import { applySeo } from './seo'
import { Toaster } from './Toaster'
import { inputClass } from './ui'
import { Home } from './tools/Home'
import { ImageCropper } from './tools/ImageCropper'
import { ImageToPdf } from './tools/ImageToPdf'
import { JsonCompare } from './tools/JsonCompare'
import { JsonFormatter } from './tools/JsonFormatter'
import { JsonToExcel } from './tools/JsonToExcel'
import { JwtDecoder } from './tools/JwtDecoder'
import { PasswordAnalyzer } from './tools/PasswordAnalyzer'
import { Pomodoro } from './tools/Pomodoro'
import { PdfMerger } from './tools/PdfMerger'
import { PdfToImage } from './tools/PdfToImage'
import { PdfToWord } from './tools/PdfToWord'
import { QrGenerator } from './tools/QrGenerator'
import { RegexTool } from './tools/RegexTool'
import { SqlFormatter } from './tools/SqlFormatter'
import { Stopwatch } from './tools/Stopwatch'
import { FindReplace } from './tools/FindReplace'
import { TextCompare } from './tools/TextCompare'
import { TextFormatter } from './tools/TextFormatter'
import { UnitConverter } from './tools/UnitConverter'
import { UuidCreator } from './tools/UuidCreator'
import { WordCounter } from './tools/WordCounter'
import { WordToPdf } from './tools/WordToPdf'

const panels = {
  json: JsonFormatter,
  diff: JsonCompare,
  text: TextCompare,
  format: TextFormatter,
  words: WordCounter,
  replace: FindReplace,
  excel: JsonToExcel,
  sql: SqlFormatter,
  jwt: JwtDecoder,
  regex: RegexTool,
  uuid: UuidCreator,
  password: PasswordAnalyzer,
  qr: QrGenerator,
  merge: PdfMerger,
  wordpdf: WordToPdf,
  pdfword: PdfToWord,
  imgpdf: ImageToPdf,
  pdfimg: PdfToImage,
  crop: ImageCropper,
  units: UnitConverter,
  timer: Stopwatch,
  pomodoro: Pomodoro,
} as const

const RECENT_KEY = 'codetools-recent'
const RECENT_LIMIT = 5
const SIDEBAR_KEY = 'codetools-sidebar'

function readPage(): Page {
  return pageFromLocation(window.location.pathname, window.location.hash)
}

function canonicalPath(page: Page): string {
  return page.path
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

function shouldHandleClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}

function readSidebarOpen(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_KEY) !== 'closed'
  } catch {
    return true
  }
}

function saveSidebarOpen(open: boolean) {
  localStorage.setItem(SIDEBAR_KEY, open ? 'open' : 'closed')
}

function App() {
  const [page, setPage] = useState<Page>(readPage)
  const [query, setQuery] = useState('')
  const [recentIds, setRecentIds] = useState<ToolId[]>(() => {
    const current = readPage()
    return current.kind === 'tool' ? saveRecent(rememberTool(current.tool.id, readRecent())) : readRecent()
  })
  const [theme, setTheme] = useState<Theme>(readTheme)
  const [sidebarOpen, setSidebarOpen] = useState(readSidebarOpen)
  const [searchOpen, setSearchOpen] = useState(false)
  const [openGroups, setOpenGroups] = useState<string[]>(() => {
    const first = toolGroups[0]
    const current = readPage()
    if (current.kind !== 'tool' || current.tool.group === first) return [first]
    return [first, current.tool.group]
  })
  const searchRef = useRef<HTMLDivElement>(null)
  const activeTool = page.kind === 'tool' ? page.tool : null
  const searching = query.trim().length > 0
  const visibleTools = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return sortedTools
    return sortedTools.filter((tool) =>
      `${tool.name} ${tool.blurb} ${tool.description} ${tool.keywords.join(' ')} ${tool.id} ${tool.slug} ${tool.group}`
        .toLowerCase()
        .includes(needle),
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
    .filter((id) => id !== activeTool?.id)
    .map((id) => toolById(id))
    .filter((tool) => tool !== undefined)
    .slice(0, 4)
  const suggestions = visibleTools

  useEffect(() => {
    applySeo(page)
    const nextPath = canonicalPath(page)
    if (window.location.pathname !== nextPath || window.location.hash) {
      window.history.replaceState(null, '', nextPath)
    }
  }, [page])

  useEffect(() => {
    if (!activeTool) return
    setOpenGroups((current) => (current.includes(activeTool.group) ? current : [...current, activeTool.group]))
  }, [activeTool])

  useEffect(() => {
    const syncFromLocation = () => {
      const next = readPage()
      setPage(next)
      if (next.kind === 'tool') {
        setRecentIds((current) => saveRecent(rememberTool(next.tool.id, current)))
      }
      window.scrollTo({ top: 0, left: 0 })
    }
    window.addEventListener('popstate', syncFromLocation)
    window.addEventListener('hashchange', syncFromLocation)
    return () => {
      window.removeEventListener('popstate', syncFromLocation)
      window.removeEventListener('hashchange', syncFromLocation)
    }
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

  function goTo(next: Page) {
    setPage(next)
    if (next.kind === 'tool') {
      setRecentIds((current) => saveRecent(rememberTool(next.tool.id, current)))
      setOpenGroups((current) => (current.includes(next.tool.group) ? current : [...current, next.tool.group]))
    }
    window.history.pushState(null, '', next.path)
    window.scrollTo({ top: 0, left: 0 })
    setQuery('')
    setSearchOpen(false)
  }

  function openTool(id: ToolId) {
    const next = toolById(id)
    if (next) goTo(pageForTool(next))
  }

  function openHome() {
    goTo(homePage)
  }

  function openTools() {
    goTo(homePage)
  }

  function toggleGroup(group: string) {
    setOpenGroups((current) =>
      current.includes(group) ? current.filter((item) => item !== group) : [...current, group],
    )
  }

  function toggleSidebar() {
    setSidebarOpen((open) => {
      const next = !open
      saveSidebarOpen(next)
      return next
    })
  }

  const Panel = activeTool ? (panels[activeTool.id] ?? JsonFormatter) : null

  return (
    <div className="flex min-h-svh flex-col gap-3 px-3 py-3 font-sans text-body antialiased sm:gap-4 sm:px-4 sm:py-4">
      <a
        href="#tool-panel"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-panel focus:px-3 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <header className="glass-strong relative z-20 rounded-2xl border border-line px-4 py-3 sm:px-6 sm:py-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 md:grid-cols-[minmax(0,1fr)_auto_auto] md:gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent font-mono text-sm font-bold text-accent-fg shadow-[0_0_0_3px_var(--accent-soft)]"
              aria-hidden="true"
            >
              {'{ }'}
            </span>
            <div className="min-w-0">
              <p className="text-[18px] leading-tight font-extrabold tracking-tight sm:text-[22px] md:text-[26px]">
                <a
                  href="/"
                  className="text-ink no-underline outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  aria-label="Daily Coding Mate home"
                  onClick={(event) => {
                    if (!shouldHandleClick(event)) return
                    event.preventDefault()
                    openHome()
                  }}
                >
                  <span className="text-accent">Daily Coding</span> <span className="text-ink">Mate</span>
                </a>
              </p>
              <p className="mt-1 text-[13px] text-pretty text-muted">Developer utilities that stay in the browser</p>
            </div>
          </div>
          <div className="md:order-3">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
          <div className="col-span-2 md:order-2 md:col-span-1">
            <MoreServicesMenu />
          </div>
        </div>
      </header>

      <div
        className={`grid min-h-0 flex-1 grid-cols-1 gap-3 md:gap-4 ${
          sidebarOpen ? 'md:grid-cols-[280px_1fr]' : ''
        }`}
      >
        {sidebarOpen ? (
        <nav
          id="tool-sidebar"
          className="order-2 grid grid-cols-2 gap-2 rounded-2xl border border-line bg-panel p-3 md:order-1 md:flex md:flex-col md:p-4"
          aria-label="Developer tools"
        >
          <div className="col-span-2 flex items-start gap-2 md:mb-1">
          <div
            ref={searchRef}
            className="relative min-w-0 flex-1"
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
                className="glass-strong absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-2xl border border-line p-1"
                role="listbox"
              >
                {suggestions.length === 0 ? (
                  <li className="px-3 py-2 text-sm text-muted">No utilities match that search.</li>
                ) : (
                  suggestions.map((tool) => (
                    <li key={tool.id}>
                      <a
                        href={toolPath(tool)}
                        className="flex w-full cursor-pointer flex-col items-start rounded-lg px-3 py-2 text-left text-ink no-underline outline-none hover:bg-accent-soft focus-visible:bg-accent-soft"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={(event) => {
                          if (!shouldHandleClick(event)) return
                          event.preventDefault()
                          openTool(tool.id)
                        }}
                      >
                        <span className="text-sm font-medium">{tool.name}</span>
                        <small className="text-[12px] text-muted">{tool.blurb}</small>
                      </a>
                    </li>
                  ))
                )}
              </ul>
            ) : null}
          </div>
          <button
            type="button"
            className="glass-chip grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-line text-ink outline-none hover:border-accent/45 hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:size-9"
            aria-label="Hide sidebar"
            aria-expanded="true"
            aria-controls="tool-sidebar"
            onClick={toggleSidebar}
          >
            <ChevronLeftIcon />
          </button>
          </div>
          <a
            href="/"
            className={`col-span-2 flex min-h-11 items-center rounded-full border px-3 py-2 text-sm font-semibold no-underline outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:mb-1 md:min-h-10 ${
              page.kind === 'home'
                ? 'border-accent bg-accent-soft text-ink'
                : 'glass-chip border-line text-ink hover:border-accent/45 hover:bg-accent-soft'
            }`}
            aria-current={page.kind === 'home' ? 'page' : undefined}
            onClick={(event) => {
              if (!shouldHandleClick(event)) return
              event.preventDefault()
              openTools()
            }}
          >
            All tools
          </a>
          {!query.trim() && recentTools.length > 0 ? (
            <div className="col-span-2 md:mb-2 md:w-full">
              <p className="mb-2 px-1 text-[12px] font-semibold tracking-wide text-muted uppercase">Recent</p>
              <div className="grid grid-cols-2 gap-1.5">
                {recentTools.map((tool) => (
                  <a
                    key={tool.id}
                    href={toolPath(tool)}
                    className="glass-chip min-h-9 truncate rounded-full border border-line px-2.5 py-2 text-left text-sm text-ink no-underline outline-none hover:border-accent/45 hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    onClick={(event) => {
                      if (!shouldHandleClick(event)) return
                      event.preventDefault()
                      openTool(tool.id)
                    }}
                  >
                    {tool.name}
                  </a>
                ))}
              </div>
            </div>
          ) : null}
          {visibleGroups.map(({ group, tools: groupTools }) => {
            const expanded = searching || openGroups.includes(group)
            return (
              <section
                key={group}
                className="col-span-2 overflow-hidden rounded-2xl border border-line bg-panel md:mb-2 md:w-full"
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
                    className="glass-chip grid size-6 place-items-center rounded-full text-xs font-bold text-accent"
                    aria-hidden="true"
                  >
                    {expanded ? '▾' : '▸'}
                  </span>
                </button>
                {expanded ? (
                  <div className="grid grid-cols-2 gap-2 border-t border-line p-2 md:flex md:flex-col">
                    {groupTools.map((tool) => (
                      <ToolNavLink
                        key={tool.id}
                        tool={tool}
                        selected={tool.id === activeTool?.id}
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
        ) : null}

        <main className="relative order-1 min-w-0 rounded-2xl border border-line bg-panel px-4 py-4 sm:px-6 sm:py-5 md:order-2 md:px-8 md:pt-7 md:pb-10" id="tool-panel">
          <div className="mb-3 flex items-center gap-2">
            {sidebarOpen ? null : (
              <button
                type="button"
                className="glass-chip inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-line px-2.5 text-sm font-semibold text-ink outline-none hover:border-accent/45 hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                aria-label="Show sidebar"
                aria-expanded="false"
                aria-controls="tool-sidebar"
                onClick={toggleSidebar}
              >
                <MenuIcon />
                Tools
              </button>
            )}
          <nav className="text-sm text-muted" aria-label="Breadcrumb">
            <a
              href="/"
              className="text-muted no-underline outline-none hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              onClick={(event) => {
                if (!shouldHandleClick(event)) return
                event.preventDefault()
                openHome()
              }}
            >
              Daily Coding Mate
            </a>
            {activeTool ? (
              <>
                <span aria-hidden="true"> / </span>
                <span className="text-ink">{activeTool.name}</span>
              </>
            ) : null}
          </nav>
          </div>
          <div className="mb-5">
            <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[32px]">{page.heading}</h1>
            <p className="mt-1 text-muted">{page.kind === 'tool' ? page.tool.description : page.description}</p>
          </div>
          {page.kind === 'home' ? <Home onOpen={(tool) => openTool(tool.id)} /> : Panel ? <Panel /> : null}
        </main>
      </div>
      <footer className="rounded-2xl border border-line bg-panel px-4 py-5 sm:px-6">
        <p className="text-sm text-muted">
          {tools.length} free tools that run in your browser: JSON formatter, word counter, find and replace, unit
          converter, PDF merger, Word to PDF, PDF to Word, image to PDF, PDF to image, and more. No upload and no account
          required.
        </p>
        <nav className="mt-3" aria-label="All tools">
          <ul className="flex flex-wrap gap-x-3 gap-y-2 text-sm">
            {tools.map((tool) => (
              <li key={tool.id}>
                <a
                  href={toolPath(tool)}
                  className="text-ink no-underline outline-none hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  onClick={(event) => {
                    if (!shouldHandleClick(event)) return
                    event.preventDefault()
                    openTool(tool.id)
                  }}
                >
                  {tool.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="mt-4 text-sm text-muted">
          Also try{' '}
          <a className="text-ink underline-offset-2 hover:underline" href="https://dailyusemate.com" rel="noreferrer">
            Daily Use Mate
          </a>{' '}
          for calculators and everyday utilities, or{' '}
          <a
            className="text-ink underline-offset-2 hover:underline"
            href="https://profile.dailyusemate.com"
            rel="noreferrer"
          >
            Resume Builder
          </a>.
        </p>
      </footer>
      <Toaster />
      <TipDownloadHost />
    </div>
  )
}

function ToolNavLink({
  tool,
  selected,
  onOpen,
}: {
  tool: Tool
  selected: boolean
  onOpen: (id: ToolId) => void
}) {
  return (
    <a
      href={toolPath(tool)}
      className={`flex min-h-11 min-w-0 flex-col items-start gap-0.5 rounded-xl border-l-4 px-3 py-2 text-left text-ink no-underline outline-none hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:w-full ${
        selected ? 'border-accent bg-accent-soft' : 'glass-chip border-transparent'
      }`}
      aria-current={selected ? 'page' : undefined}
      onClick={(event) => {
        if (!shouldHandleClick(event)) return
        event.preventDefault()
        onOpen(tool.id)
      }}
    >
      <span className="text-sm font-medium md:text-base">{tool.name}</span>
      <small className="line-clamp-2 text-[12px] leading-snug text-muted md:line-clamp-none md:text-[12.5px]">
        {tool.blurb}
      </small>
    </a>
  )
}

function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      className="inline-flex h-11 cursor-pointer items-center rounded-full px-1 text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      onClick={onToggle}
    >
      <span
        className={`theme-switch relative h-8 w-14 shrink-0 rounded-full transition-colors ${dark ? 'is-on' : ''}`}
        aria-hidden="true"
      >
        <span className="theme-switch-knob absolute left-0.5 grid size-7 place-items-center rounded-full">
          {dark ? (
            <DarkModeIcon className="theme-switch-icon" />
          ) : (
            <LightModeIcon className="theme-switch-icon" />
          )}
        </span>
      </span>
    </button>
  )
}

export default App
