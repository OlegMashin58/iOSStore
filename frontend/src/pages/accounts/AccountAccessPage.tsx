import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Button, QRCode, Spin, message } from 'antd'
import {
  CheckOutlined,
  ClockCircleOutlined,
  CopyOutlined,
  InfoCircleOutlined,
  KeyOutlined,
} from '@ant-design/icons'
import { isAxiosError } from 'axios'
import { api } from '@shared/api/client'
import { formatDuration } from '@shared/utils/format-duration'
import { useCountdown } from '@shared/hooks/use-countdown'
import styles from './accounts.module.less'

type Access = {
  login: string
  password: string
  remainingMs: number
}
type State = 'loading' | 'invalid' | 'error' | (Access & { deadline: Date })

const fields = [
  ['login', 'Логин'],
  ['password', 'Пароль'],
] as const

const AccessCard = ({ token }: { token: string }) => {
  const [state, setState] = useState<State>('loading')
  const [copied, setCopied] = useState('')
  const [attempt, setAttempt] = useState(0)
  const deadline = typeof state === 'object' ? state.deadline : null
  const { timeLeftMs, isExpired } = useCountdown(deadline)

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    let timeout: number
    const start = Date.now()
    api
      .post<Access>(
        '/accounts/access',
        { token },
        { signal: controller.signal },
      )
      .then(({ data }) => {
        if (controller.signal.aborted) return
        const end = start + data.remainingMs
        const remaining = end - Date.now()
        if (remaining <= 0) return setState('invalid')
        setState({ ...data, deadline: new Date(end) })
        timeout = window.setTimeout(() => setState('invalid'), remaining)
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        setState(
          isAxiosError(error) &&
            [400, 404].includes(error.response?.status ?? 0)
            ? 'invalid'
            : 'error',
        )
      })
    return () => {
      controller.abort()
      window.clearTimeout(timeout)
    }
  }, [token, attempt])

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') {
        setState('loading')
        setAttempt((n) => n + 1)
      }
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])

  useEffect(() => {
    if (!copied) return
    const timeout = window.setTimeout(() => setCopied(''), 1600)
    return () => window.clearTimeout(timeout)
  }, [copied])

  const copy = async (field: (typeof fields)[number][0]) => {
    if (typeof state === 'string' || isExpired) return
    try {
      await navigator.clipboard.writeText(state[field])
      setCopied(field)
    } catch {
      message.info('Выделите текст и скопируйте его вручную')
    }
  }

  if (!token || state === 'invalid') {
    return (
      <>
        <ClockCircleOutlined className={styles.statusIcon} />
        <h1>Ссылка недействительна</h1>
        <p>Попросите отправителя создать новую ссылку.</p>
      </>
    )
  }
  if (state === 'loading') return <Spin />
  if (state === 'error')
    return (
      <>
        <h1>Не удалось загрузить данные</h1>
        <Button
          onClick={() => {
            setState('loading')
            setAttempt((n) => n + 1)
          }}
        >
          Попробовать снова
        </Button>
      </>
    )

  return (
    <>
      <div className={styles.heading}>
        <span className={styles.brand}>
          <KeyOutlined /> App Store
        </span>
        <span
          className={styles.timer}
          role="timer"
          aria-label="Осталось времени"
        >
          <ClockCircleOutlined /> {formatDuration(timeLeftMs + 999).slice(3)}
        </span>
      </div>
      <div>
        <h1>Данные для входа</h1>
        <p>Нажмите на поле, чтобы скопировать текст.</p>
      </div>
      <div className={styles.fields}>
        {fields.map(([key, label]) => (
          <button
            type="button"
            className={styles.field}
            key={key}
            onClick={() => copy(key)}
            data-copied={copied === key}
          >
            <span>
              <span className={styles.label}>
                {label}{' '}
                <span role="status">{copied === key && 'Скопировано'}</span>
              </span>
              <bdi dir="ltr" translate="no">
                {state[key]}
              </bdi>
            </span>
            {copied === key ? <CheckOutlined /> : <CopyOutlined />}
          </button>
        ))}
      </div>
      <aside>
        <InfoCircleOutlined />
        <span>
          Если после ввода данных появится ошибка, попробуйте снова. Сделайте не
          больше трёх попыток.
        </span>
      </aside>
      <section className={styles.qr} aria-labelledby="account-qr-title">
        <h2 id="account-qr-title">Открыть на другом телефоне</h2>
        <p>Наведите камеру телефона на QR-код.</p>
        <QRCode
          value={`${window.location.origin}/access#${token}`}
          type="svg"
          size={220}
          marginSize={4}
          bordered={false}
          bgColor="#fff"
          color="#000"
          role="img"
          aria-label="QR-код временной ссылки на данные для входа"
        />
      </section>
    </>
  )
}

export const AccountAccessPage = () => {
  const { hash } = useLocation()
  return (
    <main className={styles.access}>
      <section className={styles.card}>
        <AccessCard key={hash} token={hash.slice(1)} />
      </section>
    </main>
  )
}
