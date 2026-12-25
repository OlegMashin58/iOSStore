// Shared with vite.config.ts, which builds a separate HTML file for every page
// so that messengers can show its title in link previews.
export const SITE_NAME = 'iOS Store'

export const DEFAULT_TITLE = 'Установка приложений на iPhone | iOS Store'

export const DEFAULT_DESCRIPTION =
  'Установка приложений на iPhone удалённо. Каталог приложений, которых нет в App Store. Быстрая оплата через СБП и поддержка на каждом шаге.'

export interface ISeoPage {
  path: string
  title: string
  description: string
  robots?: string
}

export const DOWNLOAD_PAGE: ISeoPage = {
  path: '/download',
  title: 'Ваши приложения для iPhone | iOS Store',
  description: 'Откройте ссылку на iPhone и установите приложения.',
  robots: 'noindex, nofollow',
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
