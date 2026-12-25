import {
  DEFAULT_DESCRIPTION,
  DOWNLOAD_PAGE,
  SEO_PAGES,
  SITE_NAME,
  type ISeoPage,
} from './seo.pages'

export * from './seo.pages'

export const SITE_URL = 'https://1osstore.ru'

export const DEFAULT_IMAGE = '/og-image.png'

export const getSiteUrl = () => {
  const fromEnv = String(import.meta.env.VITE_SITE_URL ?? '').replace(/\/$/, '')

  if (fromEnv) {
    return fromEnv
  }

  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
    return window.location.origin
  }

  return SITE_URL
}

export const getSeoForPath = (pathname: string): ISeoPage => {
  const exact = SEO_PAGES.find((page) => page.path === pathname)

  if (exact) {
    return exact
  }

  if (pathname.startsWith('/download')) {
    return { ...DOWNLOAD_PAGE, path: pathname }
  }

  if (pathname.startsWith('/account')) {
    return {
      path: pathname,
      title: SITE_NAME,
      description: DEFAULT_DESCRIPTION,
      robots: 'noindex, nofollow',
    }
  }

  return {
    path: pathname,
    title: `Страница не найдена | ${SITE_NAME}`,
    description: DEFAULT_DESCRIPTION,
    robots: 'noindex, follow',
  }
}

export const getJsonLd = (origin: string) => {
  const url = origin || getSiteUrl()

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${url}/#website`,
        name: SITE_NAME,
        url,
        inLanguage: 'ru-RU',
        description: DEFAULT_DESCRIPTION,
      },
      {
        '@type': 'Organization',
        '@id': `${url}/#organization`,
        name: SITE_NAME,
        url,
        logo: `${url}/favicon-192x192.png`,
      },
      {
        '@type': 'Service',
        name: 'Установка приложений на iPhone',
        description: DEFAULT_DESCRIPTION,
        provider: {
          '@id': `${url}/#organization`,
        },
        areaServed: 'RU',
        serviceType: 'Установка приложений на iPhone',
      },
    ],
  }
}
