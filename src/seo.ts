import { OG_IMAGE_PATH, SITE_NAME, absoluteUrl, defaultPage, type Page } from './catalog'
import { jsonLdForPage } from './jsonld'

function upsertMeta(selector: string, attributes: Record<string, string>) {
  const existing = document.head.querySelector(selector)
  const element = existing instanceof HTMLMetaElement ? existing : document.createElement('meta')
  if (!(existing instanceof HTMLMetaElement)) document.head.appendChild(element)
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value)
  }
}

function upsertLink(rel: string, href: string) {
  const existing = document.head.querySelector(`link[rel="${rel}"]`)
  const element = existing instanceof HTMLLinkElement ? existing : document.createElement('link')
  if (!(existing instanceof HTMLLinkElement)) {
    element.rel = rel
    document.head.appendChild(element)
  }
  element.href = href
}

function upsertJsonLd(data: unknown) {
  const existing = document.getElementById('seo-jsonld')
  const element = existing instanceof HTMLScriptElement ? existing : document.createElement('script')
  if (!(existing instanceof HTMLScriptElement)) {
    element.id = 'seo-jsonld'
    element.type = 'application/ld+json'
    document.head.appendChild(element)
  }
  element.textContent = JSON.stringify(data)
}

export function applySeo(page: Page = defaultPage()) {
  const url = absoluteUrl(page.path)
  const image = absoluteUrl(OG_IMAGE_PATH)

  document.title = page.title
  upsertMeta('meta[name="description"]', { name: 'description', content: page.description })
  upsertMeta('meta[name="keywords"]', { name: 'keywords', content: page.keywords })
  upsertMeta('meta[name="robots"]', { name: 'robots', content: 'index, follow, max-image-preview:large' })
  upsertLink('canonical', url)

  upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' })
  upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: SITE_NAME })
  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: page.title })
  upsertMeta('meta[property="og:description"]', { property: 'og:description', content: page.description })
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: url })
  upsertMeta('meta[property="og:image"]', { property: 'og:image', content: image })
  upsertMeta('meta[property="og:locale"]', { property: 'og:locale', content: 'en_US' })

  upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: page.title })
  upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: page.description })
  upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image })

  upsertJsonLd(jsonLdForPage(page))
}
