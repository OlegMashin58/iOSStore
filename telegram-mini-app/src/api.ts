export interface StoreApp {
  id: string
  name: string
  category: string
  icon: string | null
  price: number | null
  priceKopecks?: number | null
  sitePrice?: string | null
}

export type Currency = 'RUB' | 'XTR'

export function appAmount(app: StoreApp, currency: Currency) {
  return currency === 'RUB' ? (app.priceKopecks ?? null) : app.price
}

export interface User {
  id: number
  name: string
  username: string | null
  photo: string | null
}

export interface Store {
  apps: StoreApp[]
  demo: boolean
  currency?: Currency
  paymentsEnabled: boolean
  links: Record<
    'video' | 'guide' | 'terms' | 'privacy' | 'about' | 'support' | 'bot',
    string | null
  >
}

export type OrderStatus = 'pending' | 'cancelled' | 'completed'

export interface Order {
  id: string
  items: StoreApp[]
  total: number
  currency: Currency
  status: OrderStatus
  createdAt: string
}

export interface Delivery {
  url: string | null
  expiresAt: string | null
  login: string | null
  password: string | null
}

interface TelegramWebApp {
  initData: string
  ready(): void
  expand(): void
  openLink(url: string): void
  openTelegramLink(url: string): void
  openInvoice(
    url: string,
    callback: (status: 'paid' | 'cancelled' | 'failed' | 'pending') => void,
  ): void
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp }
  }
}

export function telegram() {
  const app = window.Telegram?.WebApp
  return app?.initData ? app : undefined
}

export function openLink(url: string) {
  const app = telegram()
  if (!app) {
    window.open(url, '_blank', 'noopener,noreferrer')
  } else if (new URL(url).hostname === 't.me') {
    app.openTelegramLink(url)
  } else {
    app.openLink(url)
  }
}

export async function api<T>(path: string, body?: object): Promise<T> {
  const initData = telegram()?.initData
  const headers = new Headers()
  if (initData) headers.set('Authorization', `tma ${initData}`)
  if (body) headers.set('Content-Type', 'application/json')

  const response = await fetch(`${import.meta.env.BASE_URL}api${path}`, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(
      body?.error || 'Сервис временно недоступен. Попробуйте ещё раз.',
    )
  }
  return response.json()
}
