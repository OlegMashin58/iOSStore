export const SITE_NAME = 'iOS Store'
export const SITE_URL = 'https://1osstore.ru'

export const DEFAULT_TITLE = 'Установка приложений на iPhone | iOS Store'

export const DEFAULT_DESCRIPTION =
  'Установка приложений на iPhone удалённо. Каталог приложений, которых нет в App Store. Быстрая оплата через СБП и поддержка на каждом шаге.'

export const DEFAULT_IMAGE = '/og-image.png'

export interface ISeoPage {
  path: string
  title: string
  description: string
  robots?: string
}

export const SEO_PAGES: ISeoPage[] = [
  {
    path: '/access',
    title: 'Данные аккаунта | iOS Store',
    description: 'Временная ссылка для входа в App Store.',
    robots: 'noindex, nofollow, noarchive',
  },
  {
    path: '/',
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  {
    path: '/catalog',
    title: 'Каталог приложений для iPhone | iOS Store',
    description:
      'Каталог приложений для iPhone: соцсети, банки и сервисы, которых нет в App Store. Выберите приложения и получите ссылки на установку.',
  },
  {
    path: '/guide',
    title: 'Инструкция по установке приложений на iPhone | iOS Store',
    description:
      'Пошаговая инструкция: как установить приложение на iPhone по ссылке. Простые шаги без лишних сложностей.',
  },
]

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

  if (pathname.startsWith('/account') || pathname.startsWith('/download')) {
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
