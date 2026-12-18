import {
  DownloadOutlined,
  ExportOutlined,
  ReloadOutlined,
} from '@ant-design/icons'
import { useEffect, useState, type ReactNode } from 'react'
import { api, type Order } from './api'
import { ItemList, Price } from './ui'

type Checkout = {
  order: Order
  paymentStarted: boolean
  paymentEnabled: boolean
  confirmationUrl?: string | null
  telegramUrl?: string
  termsUrl?: string
  privacyUrl?: string
  supportUrl?: string
}

type InstallApp = { id: string; name: string; manifest: string }

function SitePage({ children }: { children: ReactNode }) {
  return (
    <div className="store-shell">
      <header className="store-header">
        <a className="brand site-link" href="/">
          <span className="brand-icon">
            <DownloadOutlined />
          </span>
          <strong>
            iOS<span>Store</span>
          </strong>
        </a>
      </header>
      <main className="website-page">{children}</main>
    </div>
  )
}

export function WebsiteCheckout({ token }: { token: string }) {
  const [checkout, setCheckout] = useState<Checkout | null>(null)
  const [checking, setChecking] = useState(() =>
    new URLSearchParams(location.search).has('return'),
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const endpoint = `/web-checkout/${token}`

  useEffect(() => {
    let active = true
    let timer: number | undefined
    let attempts = 0
    async function update() {
      try {
        const next = await api<Checkout>(endpoint)
        if (!active) return
        setCheckout(next)
        setError('')
        if (
          checking &&
          next.order.status === 'pending' &&
          next.paymentStarted &&
          attempts++ < 15
        ) {
          timer = window.setTimeout(update, 2600)
        }
      } catch (error) {
        if (active) setError((error as Error).message)
      }
    }
    void update()
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [checking, endpoint])

  useEffect(() => {
    if (checkout?.order.status !== 'completed' || !checkout.telegramUrl) return
    const url = checkout.telegramUrl
    const timer = window.setTimeout(() => location.replace(url), 1200)
    return () => window.clearTimeout(timer)
  }, [checkout?.order.status, checkout?.telegramUrl])

  async function pay() {
    setBusy(true)
    setError('')
    try {
      const next = await api<Checkout>(`${endpoint}/pay`, {})
      setCheckout(next)
      if (next.confirmationUrl) location.assign(next.confirmationUrl)
      else if (next.paymentStarted && next.order.status === 'pending')
        setChecking(true)
    } catch (error) {
      setError((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function refresh() {
    setBusy(true)
    setError('')
    try {
      setCheckout(await api<Checkout>(endpoint))
    } catch (error) {
      setError((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const status = checkout?.order.status
  const waiting = checking && checkout?.paymentStarted && status === 'pending'
  const heading =
    status === 'completed'
      ? 'Оплата прошла'
      : status === 'cancelled'
        ? 'Платёж отменён'
        : 'Оплата заказа'

  return (
    <SitePage>
      <div className="section-heading">
        <h1>{heading}</h1>
      </div>
      {error && (
        <p className="feedback error" role="alert">
          {error}
        </p>
      )}
      {!checkout && !error && (
        <p className="loading" role="status">
          Проверяем заказ…
        </p>
      )}
      {checkout && (
        <section className="order-card" aria-label="Состав заказа">
          <ItemList items={checkout.order.items} currency="RUB" />
          <div className="sheet-total">
            <strong>Итого</strong>
            <Price value={checkout.order.total} currency="RUB" />
          </div>
          {status === 'completed' ? (
            <p className="muted">
              Возвращаем в Telegram. Ссылки на установку доступны в заказе.
            </p>
          ) : status === 'cancelled' ? (
            <p className="muted">Оформите новый заказ в каталоге.</p>
          ) : waiting ? (
            <>
              <p className="muted" role="status">
                Ожидаем подтверждения от ЮKassa.
              </p>
              <button
                className="secondary full"
                type="button"
                onClick={() => void refresh()}
                disabled={busy}
              >
                Проверить оплату <ReloadOutlined />
              </button>
            </>
          ) : (
            <>
              <button
                className="primary full"
                type="button"
                onClick={() => void pay()}
                disabled={busy || !checkout.paymentEnabled}
              >
                {busy ? 'Открываем оплату…' : 'Оплатить'}
              </button>
              <p className="legal-note">
                Оплата через ЮKassa.{' '}
                {checkout.termsUrl && (
                  <a
                    className="text-button"
                    href={checkout.termsUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Оферта
                  </a>
                )}
                {checkout.termsUrl && checkout.privacyUrl && ' · '}
                {checkout.privacyUrl && (
                  <a
                    className="text-button"
                    href={checkout.privacyUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Политика конфиденциальности
                  </a>
                )}
              </p>
              {!checkout.paymentEnabled && (
                <p className="muted">Оплата пока недоступна.</p>
              )}
            </>
          )}
          {(status !== 'pending' || waiting) && checkout.telegramUrl && (
            <a className="secondary full site-link" href={checkout.telegramUrl}>
              Вернуться в Telegram <ExportOutlined />
            </a>
          )}
          {checkout.supportUrl &&
            status === 'pending' &&
            (waiting || error) && (
              <a className="text-button" href={checkout.supportUrl}>
                Связаться с поддержкой
              </a>
            )}
        </section>
      )}
    </SitePage>
  )
}

export function WebsiteInstall({ token }: { token: string }) {
  const [apps, setApps] = useState<InstallApp[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    void api<InstallApp[]>(`/install/${token}`)
      .then(setApps)
      .catch(() => setFailed(true))
  }, [token])

  return (
    <SitePage>
      <div className="section-heading">
        <h1>Установка приложений</h1>
      </div>
      {failed ? (
        <p className="feedback error" role="alert">
          Ссылка недоступна. Запросите новую в заказе Telegram.
        </p>
      ) : apps ? (
        <section className="order-card" aria-label="Ссылки на установку">
          <p className="muted">
            Откройте эту страницу на iPhone с iOS 17.6 или новее.
          </p>
          {apps.map((app) => (
            <a
              key={app.id}
              className="primary full site-link"
              href={`itms-services://?action=download-manifest&url=${encodeURIComponent(app.manifest)}`}
            >
              Установить {app.name} <DownloadOutlined />
            </a>
          ))}
          <a className="secondary full site-link" href="/guide">
            Инструкция по установке <ExportOutlined />
          </a>
        </section>
      ) : (
        <p className="loading" role="status">
          Загружаем ссылки…
        </p>
      )}
    </SitePage>
  )
}
