import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { Plugin } from 'vite'
import {
  SITE_NAME,
  absoluteUrl,
  defaultPage,
  escapeHtml,
  homePage,
  pageForTool,
  toolPath,
  tools,
  type Page,
} from './src/catalog.js'
import { jsonLdForPage } from './src/jsonld.js'

function replaceTag(html: string, pattern: RegExp, replacement: string): string {
  if (!pattern.test(html)) {
    throw new Error(`SEO prerender could not find ${pattern}`)
  }
  return html.replace(pattern, replacement)
}

function fallbackMarkup(page: Page): string {
  const links = tools
    .map(
      (tool) =>
        `<li><a href="${toolPath(tool)}">${escapeHtml(tool.seoTitle)}</a> — ${escapeHtml(tool.description)}</li>`,
    )
    .join('')

  return `<main>
      <h1>${escapeHtml(page.heading)}</h1>
      <p>${escapeHtml(page.description)}</p>
      <p>${escapeHtml(SITE_NAME)} runs these developer tools in your browser. Your data is not uploaded. Enable JavaScript to use the tools.</p>
      <nav aria-label="Developer tools">
        <ul>${links}</ul>
      </nav>
    </main>`
}

function applyPage(html: string, page: Page): string {
  const url = absoluteUrl(page.path)
  const jsonLd = JSON.stringify(jsonLdForPage(page))

  let next = html
  next = replaceTag(next, /<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(page.title)}</title>`)
  next = replaceTag(
    next,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escapeHtml(page.description)}" />`,
  )
  next = replaceTag(
    next,
    /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/,
    `<meta name="keywords" content="${escapeHtml(page.keywords)}" />`,
  )
  next = replaceTag(next, /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`)
  next = replaceTag(
    next,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${escapeHtml(page.title)}" />`,
  )
  next = replaceTag(
    next,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${escapeHtml(page.description)}" />`,
  )
  next = replaceTag(next, /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${url}" />`)
  next = replaceTag(
    next,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${escapeHtml(page.title)}" />`,
  )
  next = replaceTag(
    next,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${escapeHtml(page.description)}" />`,
  )
  next = replaceTag(
    next,
    /<script type="application\/ld\+json" id="seo-jsonld">[\s\S]*?<\/script>/,
    `<script type="application/ld+json" id="seo-jsonld">${jsonLd}</script>`,
  )
  next = replaceTag(next, /<noscript>[\s\S]*?<\/noscript>/, `<noscript>${fallbackMarkup(page)}</noscript>`)
  if (next.includes('<div id="root">') && !next.includes('<div id="root"></div>')) {
    throw new Error('SEO prerender must leave #root empty so the fallback cannot flash before React mounts')
  }
  return next
}

function sitemapXml(): string {
  const landing = defaultPage()
  const urls = [landing, homePage, ...tools.filter((tool) => tool.id !== 'pomodoro').map((tool) => pageForTool(tool))]
  const body = urls
    .map((page) => {
      const priority = page.path === '/' ? '1.0' : page.kind === 'home' ? '0.9' : '0.8'
      return `  <url>
    <loc>${absoluteUrl(page.path)}</loc>
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`
}

export function seoPlugin(): Plugin {
  return {
    name: 'daily-coding-mate-seo',
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const raw = req.url ?? '/'
        const [pathname, search] = raw.split('?')
        const slug = pathname.replace(/\/$/, '').slice(1)
        if (slug === 'tools' && !pathname.endsWith('/')) {
          req.url = `/tools/${search ? `?${search}` : ''}`
        } else if (slug && tools.some((tool) => tool.slug === slug) && !pathname.endsWith('/')) {
          req.url = `/${slug}/${search ? `?${search}` : ''}`
        }
        next()
      })
    },
    closeBundle() {
      const dist = resolve(process.cwd(), 'dist')
      const indexPath = resolve(dist, 'index.html')
      const source = readFileSync(indexPath, 'utf8')
      writeFileSync(indexPath, applyPage(source, defaultPage()))

      const toolsHtml = applyPage(source, homePage)
      mkdirSync(resolve(dist, 'tools'), { recursive: true })
      writeFileSync(resolve(dist, 'tools', 'index.html'), toolsHtml)
      writeFileSync(resolve(dist, 'tools.html'), toolsHtml)

      for (const tool of tools) {
        const page = pageForTool(tool)
        const html = applyPage(source, page)
        const file = resolve(dist, tool.slug, 'index.html')
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, html)
        writeFileSync(resolve(dist, `${tool.slug}.html`), html)
        if (tool.id === 'pomodoro') {
          mkdirSync(resolve(dist, 'pomodoro-timer'), { recursive: true })
          writeFileSync(resolve(dist, 'pomodoro-timer', 'index.html'), html)
          writeFileSync(resolve(dist, 'pomodoro-timer.html'), html)
        }
      }

      writeFileSync(resolve(dist, 'sitemap.xml'), sitemapXml())
    },
  }
}