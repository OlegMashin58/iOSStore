import {
  AppstoreOutlined,
  CheckOutlined,
  CloseOutlined,
  PlusOutlined,
  StarFilled,
  UserOutlined,
} from '@ant-design/icons'
import { useEffect, useRef, type ReactNode } from 'react'
import { appAmount, type Currency, type StoreApp, type User } from './api'

const number = new Intl.NumberFormat('ru-RU')
const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})
export const date = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function Price({
  value,
  currency = 'XTR',
}: {
  value: number
  currency?: Currency
}) {
  if (currency === 'RUB')
    return <span className="price">{rubles.format(value / 100)}</span>

  return (
    <span className="price" aria-label={`${value} Telegram Stars`}>
      <StarFilled />
      {number.format(value)}
    </span>
  )
}

export function AppIcon({ app }: { app: StoreApp }) {
  return (
    <span className="app-icon" aria-hidden="true">
      <AppstoreOutlined />
      {app.icon && (
        <img
          src={app.icon}
          alt=""
          loading="lazy"
          onError={(event) => {
            event.currentTarget.hidden = true
          }}
        />
      )}
    </span>
  )
}

export function ItemList({
  items,
  currency,
}: {
  items: StoreApp[]
  currency: Currency
}) {
  return (
    <ul className="item-list">
      {items.map((app) => {
        const amount = appAmount(app, currency)
        return (
          <li key={app.id}>
            <AppIcon app={app} />
            <span>{app.name}</span>
            {amount !== null && <Price value={amount} currency={currency} />}
          </li>
        )
      })}
    </ul>
  )
}

export function Avatar({ user }: { user: User | null }) {
  return (
    <span className="avatar" aria-hidden="true">
      {user?.name ? (
        user.name.trim().slice(0, 1).toUpperCase()
      ) : (
        <UserOutlined />
      )}
      {user?.photo && (
        <img
          src={user.photo}
          alt=""
          onError={(event) => {
            event.currentTarget.hidden = true
          }}
        />
      )}
    </span>
  )
}

export function AppCard({
  app,
  currency,
  selected,
  toggle,
}: {
  app: StoreApp
  currency: Currency
  selected: boolean
  toggle: () => void
}) {
  const amount = appAmount(app, currency)

  return (
    <button
      type="button"
      className={`app-card${selected ? ' selected' : ''}`}
      onClick={toggle}
      aria-pressed={selected}
      disabled={amount === null}
    >
      <AppIcon app={app} />
      <span className="app-label">
        <strong>{app.name}</strong>
        <small>{app.category}</small>
      </span>
      {amount === null ? (
        <small className="unavailable">{app.sitePrice || 'Недоступно'}</small>
      ) : (
        <>
          <Price value={amount} currency={currency} />
          <span className="add-icon" aria-hidden="true">
            {selected ? <CheckOutlined /> : <PlusOutlined />}
          </span>
        </>
      )}
    </button>
  )
}

export function Sheet({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div className="sheet-body">
        <div className="sheet-handle" aria-hidden="true" />
        <header className="sheet-header">
          <h2 id="sheet-title">{title}</h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Закрыть"
            onClick={close}
          >
            <CloseOutlined />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
