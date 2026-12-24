import {
  OG_IMAGE_PATH,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  pageForTool,
  tools,
  type Page,
} from './catalog.js'

export function jsonLdForPage(page: Page) {
  const website = {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: `${SITE_URL}/`,
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    keywords: SITE_KEYWORDS,
    publisher: {
      '@type': 'Organization',
      name: 'DailyUseMate',
      url: 'https://dailyusemate.com',
    },
  }

  if (page.kind === 'home') {
    return {
      '@context': 'https://schema.org',
      '@graph': [
        website,
        {
          '@type': 'WebApplication',
          '@id': `${SITE_URL}/#app`,
          name: SITE_NAME,
          url: absoluteUrl(page.path),
          description: SITE_DESCRIPTION,
          keywords: SITE_KEYWORDS,
          applicationCategory: 'DeveloperApplication',
          operatingSystem: 'Any',
          browserRequirements: 'Requires JavaScript',
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
          },
          image: absoluteUrl(OG_IMAGE_PATH),
        },
        {
          '@type': 'ItemList',
          name: `${SITE_NAME} tools`,
          itemListElement: tools.map((tool, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: tool.seoTitle,
            url: absoluteUrl(pageForTool(tool).path),
          })),
        },
      ],
    }
  }

  const url = absoluteUrl(page.path)
  return {
    '@context': 'https://schema.org',
    '@graph': [
      website,
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: page.title,
        description: page.description,
        keywords: page.keywords,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        breadcrumb: {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: SITE_NAME,
              item: `${SITE_URL}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: page.tool.seoTitle,
              item: url,
            },
          ],
        },
      },
      {
        '@type': 'SoftwareApplication',
        name: page.tool.seoTitle,
        url,
        description: page.description,
        keywords: page.keywords,
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Any',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      },
    ],
  }
}
