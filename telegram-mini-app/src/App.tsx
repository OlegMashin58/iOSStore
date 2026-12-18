import {
  AppstoreOutlined,
  CloseOutlined,
  DownloadOutlined,
  ExportOutlined as ArrowUpRightOutlined,
  FileTextOutlined,
  InfoCircleOutlined,
  MobileOutlined,
  PlayCircleFilled,
  ProfileOutlined,
  ReloadOutlined,
  RightOutlined,
  SearchOutlined,
  ShoppingOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  api,
  appAmount,
  openLink,
  telegram,
  type Currency,
  type Delivery,
  type Order,
  type Store,
  type User,
} from './api'
import { AppCard, Avatar, date, ItemList, Price, Sheet } from './ui'

const tabs = [
  { id: 'catalog', label: 'Каталог', Icon: AppstoreOutlined },
  { id: 'orders', label: 'Заказы', Icon: ProfileOutlined },
  { id: 'profile', label: 'Профиль', Icon: UserOutlined },
] as const

const documents = {
  terms: 'Публичная оферта',
  privacy: 'Политика конфиденциальности',
  about: 'О магазине',
}
const statuses = {
  pending: 'Ждёт оплаты',
  cancelled: 'Отменён',
  completed: 'Завершён',
}
type Tab = (typeof tabs)[number]['id']
type Document = keyof typeof documents
type View =
  | { kind: 'guide' | 'checkout' }
  | { kind: 'demo-payment'; order: Order }
  | { kind: 'delivery'; order: Order; delivery: Delivery }
  | { kind: 'document'; document: Document; returnToCheckout: boolean }

const count = new Intl.PluralRules('ru')
function itemCount(total: number) {
  const form = count.select(total)
  return `${total} ${form === 'one' ? 'приложение' : form === 'few' ? 'приложения' : 'приложений'}`
}

export function App() {
  const [requestedOrder] = useState(() =>
    new URLSearchParams(location.search).get('order'),
  )
  const [store, setStore] = useState<Store | null>(null)
  const [storeError, setStoreError] = useState('')
  const [user, setUser] = useState<User | null>(null)
  const [identityLoading, setIdentityLoading] = useState(true)
  const [tab, setTab] = useState<Tab>(requestedOrder ? 'orders' : 'catalog')
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [orders, setOrders] = useState<Order[]>([])
  const [orderLoading, setOrderLoading] = useState(false)
  const [view, setView] = useState<View | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const draft = useRef<{ key: string; id: string } | null>(null)
  const openedRequestedOrder = useRef(false)

  const loadStore = useCallback(async () => {
    setStoreError('')
    try {
      setStore(await api<Store>('/store'))
    } catch (error) {
      setStoreError((error as Error).message)
    }
  }, [])

  const loadOrders = useCallback(async () => {
    setOrderLoading(true)
    try {
      const current = await api<Order[]>('/orders')
      setOrders(current)
      return current
    } finally {
      setOrderLoading(false)
    }
  }, [])

  useEffect(() => {
    telegram()?.ready()
    telegram()?.expand()
    void loadStore()
    void api<User>('/me')
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setIdentityLoading(false))
  }, [loadStore])

  useEffect(() => {
    if (tab === 'orders' && user)
      void loadOrders().catch((error: Error) => setError(error.message))
  }, [tab, user, loadOrders])

  const showDelivery = useCallback(async (order: Order) => {
    const data = await api<Delivery>(`/orders/${order.id}/delivery`, {})
    setError('')
    setView({ kind: 'delivery', order, delivery: data })
  }, [])

  useEffect(() => {
    if (!requestedOrder || tab !== 'orders' || openedRequestedOrder.current)
      return
    const order = orders.find(
      (item) => item.id === requestedOrder && item.status === 'completed',
    )
    if (!order) return
    openedRequestedOrder.current = true
    void showDelivery(order).catch((error: Error) => setError(error.message))
  }, [orders, requestedOrder, showDelivery, tab])

  const apps = store?.apps ?? []
  const needle = search.toLocaleLowerCase('ru').trim()
  const filtered = apps.filter((app) =>
    `${app.name} ${app.category}`.toLocaleLowerCase('ru').includes(needle),
  )
  const currency: Currency = store?.paymentsEnabled
    ? (store.currency ?? 'XTR')
    : 'RUB'
  const selected = apps.filter(
    (app) => selectedIds.has(app.id) && appAmount(app, currency) !== null,
  )
  const total = selected.reduce(
    (sum, app) => sum + (appAmount(app, currency) ?? 0),
    0,
  )
  const paymentEnabled = Boolean(user && store?.paymentsEnabled)

  function navigate(next: Tab) {
    setTab(next)
    setError('')
    setNotice('')
    window.scrollTo({ top: 0 })
  }

  function toggle(id: string) {
    setSelectedIds((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function editView(next: View | null) {
    setError('')
    setView(next)
  }

  function closeView() {
    if (busy) return
    editView(
      view?.kind === 'document' && view.returnToCheckout
        ? { kind: 'checkout' }
        : null,
    )
  }

  function openDocument(document: Document, returnToCheckout = false) {
    const url = store?.links[document]
    if (url && document !== 'about') openLink(url)
    else editView({ kind: 'document', document, returnToCheckout })
  }

  async function action(run: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await run()
    } catch (error) {
      setError((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function refreshPayment(order: Order) {
    setNotice('Проверяем оплату…')
    for (let attempt = 0; attempt < 8; attempt++) {
      if (attempt)
        await new Promise((resolve) => window.setTimeout(resolve, 1200))
      const current = (await loadOrders()).find((item) => item.id === order.id)
      if (current?.status === 'completed') {
        setNotice('')
        await showDelivery(current)
        return
      }
      if (current?.status === 'cancelled') {
        setNotice('Заказ отменён.')
        return
      }
    }
    setNotice(
      'Подтверждение оплаты ещё обрабатывается. Статус можно обновить в заказах.',
    )
  }

  async function openInvoice(order: Order) {
    if (store?.demo) {
      editView({ kind: 'demo-payment', order })
      return
    }
    const app = telegram()
    if (order.currency === 'RUB') {
      const { url } = await api<{ url: string }>(
        `/orders/${order.id}/invoice`,
        {},
      )
      openLink(url)
      return
    }
    if (!app || typeof app.openInvoice !== 'function')
      throw new Error('Для оплаты откройте каталог из Telegram')
    const { url } = await api<{ url: string }>(
      `/orders/${order.id}/invoice`,
      {},
    )
    app.openInvoice(url, (status) => {
      if (status === 'paid' || status === 'pending')
        void refreshPayment(order).catch((error: Error) => {
          setNotice('')
          setError(error.message)
        })
      if (status === 'failed')
        setError('Telegram не завершил оплату. Счёт доступен в заказах.')
    })
  }

  async function purchase() {
    const appIds = selected.map((app) => app.id)
    const key = JSON.stringify([appIds, total, currency])
    if (draft.current?.key !== key)
      draft.current = { key, id: crypto.randomUUID() }

    const order = await api<Order>('/orders', {
      appIds,
      requestId: draft.current.id,
      expectedTotal: total,
      expectedCurrency: currency,
    })
    draft.current = null
    setSelectedIds(new Set())
    editView(null)
    navigate('orders')
    if (order.status === 'pending') await openInvoice(order)
    else if (order.status === 'completed') await showDelivery(order)
  }

  async function demoPayment(order: Order) {
    const paid = await api<Order>(`/orders/${order.id}/demo-pay`, {})
    editView(null)
    await loadOrders()
    await showDelivery(paid)
  }

  async function cancelOrder(order: Order) {
    await api<Order>(`/orders/${order.id}/cancel`, {})
    await loadOrders()
  }

  const errorMessage = error && (
    <p className="feedback error" role="alert">
      {error}
    </p>
  )
  const telegramOnly = (
    <div className="empty-panel">
      <UserOutlined />
      <p>
        {identityLoading
          ? 'Проверяем профиль…'
          : 'Откройте мини-приложение через Telegram'}
      </p>
      {!identityLoading && store?.links.bot && (
        <button
          className="secondary"
          onClick={() => openLink(store.links.bot!)}
        >
          Открыть бота <ArrowUpRightOutlined />
        </button>
      )}
    </div>
  )

  return (
    <div className="store-shell">
      <header className="store-header">
        <button
          className="brand"
          onClick={() => navigate('catalog')}
          aria-label="iOS Store, открыть каталог"
        >
          <span className="brand-icon">
            <DownloadOutlined />
          </span>
          <strong>
            iOS<span>Store</span>
          </strong>
        </button>
        <div className="header-actions">
          {store?.demo && <span className="demo-badge">Демо</span>}
          <button
            className="avatar-button"
            onClick={() => navigate('profile')}
            aria-label="Открыть профиль"
          >
            <Avatar user={user} />
          </button>
        </div>
      </header>

      <main className={tab === 'catalog' && selected.length ? 'with-cart' : ''}>
        {tab === 'catalog' && (
          <>
            <p className="compatibility">
              <MobileOutlined />{' '}
              <span>
                Для установки нужна <strong>iOS 17.6 или новее</strong>
              </span>
            </p>

            <button
              className="video-banner"
              onClick={() => editView({ kind: 'guide' })}
            >
              <span className="banner-copy">
                <span>Видеоинструкция</span>
                <strong>
                  Как установить
                  <br />
                  приложения
                </strong>
              </span>
              <span className="banner-play" aria-hidden="true">
                <PlayCircleFilled />
              </span>
            </button>

            <section className="catalog" aria-labelledby="catalog-title">
              <div className="section-heading">
                <h1 id="catalog-title">Каталог</h1>
                {store && <span>{itemCount(filtered.length)}</span>}
              </div>
              <div className="search-box">
                <SearchOutlined aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Поиск приложений"
                  placeholder="Поиск приложений"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Очистить поиск"
                    onClick={() => setSearch('')}
                  >
                    <CloseOutlined />
                  </button>
                )}
              </div>
              {store && !store.paymentsEnabled && (
                <p className="feedback" role="status">
                  Онлайн-оплата пока недоступна.
                </p>
              )}
              {storeError ? (
                <div className="empty-panel" role="alert">
                  <p>{storeError}</p>
                  <button
                    className="secondary"
                    onClick={() => void loadStore()}
                  >
                    Повторить <ReloadOutlined />
                  </button>
                </div>
              ) : !store ? (
                <p className="loading" role="status">
                  Загружаем приложения…
                </p>
              ) : filtered.length ? (
                <div className="app-list">
                  {filtered.map((app) => (
                    <AppCard
                      key={app.id}
                      app={app}
                      currency={currency}
                      selected={selectedIds.has(app.id)}
                      toggle={() => toggle(app.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-panel">
                  <SearchOutlined />
                  <p>
                    {search.trim()
                      ? 'Приложения не найдены'
                      : 'Каталог пока пуст'}
                  </p>
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'orders' && (
          <section aria-labelledby="orders-title">
            <div className="section-heading">
              <h1 id="orders-title">Заказы</h1>
              {user && (
                <button
                  className="icon-button"
                  aria-label="Обновить заказы"
                  disabled={orderLoading || busy}
                  onClick={() =>
                    void action(async () => {
                      await loadOrders()
                    })
                  }
                >
                  <ReloadOutlined />
                </button>
              )}
            </div>
            {notice && (
              <p className="feedback" role="status">
                {notice}
              </p>
            )}
            {!user ? (
              telegramOnly
            ) : orderLoading && !orders.length ? (
              <p className="loading" role="status">
                Загружаем заказы…
              </p>
            ) : !orders.length ? (
              <div className="empty-panel">
                <ShoppingOutlined />
                <h2>Заказов пока нет</h2>
                <button
                  className="secondary"
                  onClick={() => navigate('catalog')}
                >
                  Перейти в каталог <RightOutlined />
                </button>
              </div>
            ) : (
              <div className="orders-list">
                {orders.map((order) => (
                  <article className="order-card" key={order.id}>
                    <div className="order-head">
                      <span className={`status ${order.status}`}>
                        {statuses[order.status]}
                      </span>
                      <time dateTime={order.createdAt}>
                        {date.format(new Date(order.createdAt))}
                      </time>
                    </div>
                    <ItemList items={order.items} currency={order.currency} />
                    <div className="order-total">
                      <span>Итого</span>
                      <Price value={order.total} currency={order.currency} />
                    </div>
                    {order.status === 'pending' && (
                      <div className="order-actions">
                        <button
                          className="secondary"
                          disabled={busy}
                          onClick={() => void action(() => cancelOrder(order))}
                        >
                          Отменить
                        </button>
                        <button
                          className="primary"
                          disabled={busy || !paymentEnabled}
                          onClick={() => void action(() => openInvoice(order))}
                        >
                          Оплатить
                        </button>
                      </div>
                    )}
                    {order.status === 'completed' && (
                      <button
                        className="primary full"
                        disabled={busy}
                        onClick={() => void action(() => showDelivery(order))}
                      >
                        Получить приложения <DownloadOutlined />
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'profile' && (
          <section aria-labelledby="profile-title">
            <div className="section-heading">
              <h1 id="profile-title">Профиль</h1>
            </div>
            {user ? (
              <div className="profile-card">
                <Avatar user={user} />
                <div>
                  <h2>{user.name}</h2>
                  <p>
                    {user.username
                      ? `@${user.username}`
                      : `Telegram ID ${user.id}`}
                  </p>
                </div>
              </div>
            ) : (
              telegramOnly
            )}
            <div className="documents">
              <h2>Документы</h2>
              {(Object.keys(documents) as Document[]).map((document) => (
                <button
                  className="document-row"
                  key={document}
                  onClick={() => openDocument(document)}
                >
                  <span className="document-icon">
                    {document === 'about' ? (
                      <InfoCircleOutlined />
                    ) : (
                      <FileTextOutlined />
                    )}
                  </span>
                  <span>{documents[document]}</span>
                  <RightOutlined />
                </button>
              ))}
            </div>
            {store?.links.support && (
              <button
                className="secondary support"
                onClick={() => openLink(store.links.support!)}
              >
                Написать в поддержку <ArrowUpRightOutlined />
              </button>
            )}
          </section>
        )}
        {!view && errorMessage}
      </main>

      <div className="bottom-dock">
        {tab === 'catalog' && selected.length > 0 && (
          <aside className="cart" aria-label="Выбранные приложения">
            <button
              className="icon-button cart-reset"
              aria-label="Сбросить выбор"
              onClick={() => setSelectedIds(new Set())}
            >
              <CloseOutlined />
            </button>
            <div className="cart-total" aria-live="polite">
              <small>{itemCount(selected.length)}</small>
              <Price value={total} currency={currency} />
            </div>
            <button
              className="primary"
              onClick={() => editView({ kind: 'checkout' })}
            >
              {store?.paymentsEnabled ? 'Купить' : 'К оформлению'}{' '}
              <RightOutlined />
            </button>
          </aside>
        )}
        <nav className="bottom-nav" aria-label="Навигация по магазину">
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              className={tab === id ? 'active' : ''}
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => navigate(id)}
            >
              <span className="nav-icon">
                <Icon />
              </span>
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>

      {view?.kind === 'guide' && (
        <Sheet title="Как установить приложения" close={closeView}>
          {store?.links.video ? (
            <video
              className="guide-video"
              controls
              playsInline
              poster={`${import.meta.env.BASE_URL}install-cover.png`}
              src={store.links.video}
            />
          ) : (
            <p className="muted">
              Видео ещё готовится. Откройте пошаговую инструкцию по установке.
            </p>
          )}
          {store?.links.guide && (
            <button
              className="secondary full"
              onClick={() => openLink(store.links.guide!)}
            >
              Открыть инструкцию <ArrowUpRightOutlined />
            </button>
          )}
        </Sheet>
      )}

      {view?.kind === 'checkout' && (
        <Sheet title="Ваш заказ" close={closeView}>
          <ItemList items={selected} currency={currency} />
          <div className="sheet-total">
            <div>
              <strong>{store?.paymentsEnabled ? 'К оплате' : 'Итого'}</strong>
              <small>{itemCount(selected.length)}</small>
            </div>
            <Price value={total} currency={currency} />
          </div>
          {errorMessage}
          {!paymentEnabled && (
            <p className="muted">
              {!store?.paymentsEnabled
                ? 'Оплата пока недоступна.'
                : 'Для оплаты откройте каталог в Telegram.'}
            </p>
          )}
          <button
            className="primary full"
            disabled={!paymentEnabled || busy || !selected.length}
            onClick={() => void action(purchase)}
          >
            {busy ? 'Оформляем…' : 'Оплатить'}
          </button>
          {store?.paymentsEnabled && currency === 'RUB' && (
            <p className="legal-note">
              Откроется страница оплаты на сайте iOS Store.
            </p>
          )}
          {store?.paymentsEnabled && currency === 'XTR' && (
            <p className="legal-note">
              Оплачивая заказ, вы принимаете{' '}
              <button
                className="text-button"
                onClick={() => openDocument('terms', true)}
              >
                условия оферты
              </button>{' '}
              и{' '}
              <button
                className="text-button"
                onClick={() => openDocument('privacy', true)}
              >
                политику конфиденциальности
              </button>
              .
            </p>
          )}
        </Sheet>
      )}

      {view?.kind === 'document' && (
        <Sheet title={documents[view.document]} close={closeView}>
          <p className="muted">
            {view.document === 'about'
              ? 'iOS Store — каталог приложений для iPhone. Ссылки на установку и инструкция доступны в завершённых заказах.'
              : 'Документ появится после настройки магазина.'}
          </p>
          {view.document === 'about' && store?.links.about && (
            <button
              className="secondary full"
              onClick={() => openLink(store.links.about!)}
            >
              Сайт iOS Store <ArrowUpRightOutlined />
            </button>
          )}
        </Sheet>
      )}

      {view?.kind === 'demo-payment' && (
        <Sheet title="Тестовая оплата" close={closeView}>
          <p className="muted">
            Подтвердите тестовую покупку. Stars не списываются.
          </p>
          <div className="sheet-total">
            <strong>К оплате</strong>
            <Price value={view.order.total} />
          </div>
          {errorMessage}
          <button
            className="primary full"
            disabled={busy}
            onClick={() => void action(() => demoPayment(view.order))}
          >
            Подтвердить
          </button>
        </Sheet>
      )}

      {view?.kind === 'delivery' && (
        <Sheet title="Ваши приложения" close={closeView}>
          <ItemList items={view.order.items} currency={view.order.currency} />
          {view.delivery.url ? (
            <>
              <button
                className="primary full"
                onClick={() => openLink(view.delivery.url!)}
              >
                Открыть ссылки на установку <ArrowUpRightOutlined />
              </button>
              {view.delivery.expiresAt && (
                <p className="muted">
                  Ссылка действует до{' '}
                  {date.format(new Date(view.delivery.expiresAt))}. Новую можно
                  получить в заказе.
                </p>
              )}
            </>
          ) : (
            <p className="muted">
              В демо вместо установочной ссылки показан пример выдачи.
            </p>
          )}
          {store?.links.guide && (
            <button
              className="secondary full"
              onClick={() => openLink(store.links.guide!)}
            >
              Инструкция по установке <ArrowUpRightOutlined />
            </button>
          )}
          {view.delivery.login && view.delivery.password && (
            <div className="delivery-account">
              <h3>Данные аккаунта для установки</h3>
              <div>
                <small>Логин</small>
                <code>{view.delivery.login}</code>
              </div>
              <details>
                <summary>Показать пароль</summary>
                <code>{view.delivery.password}</code>
              </details>
            </div>
          )}
          {store?.links.support && (
            <button
              className="text-button"
              onClick={() => openLink(store.links.support!)}
            >
              Связаться с поддержкой
            </button>
          )}
        </Sheet>
      )}
    </div>
  )
}
