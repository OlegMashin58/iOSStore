import { createHmac, timingSafeEqual } from 'node:crypto'

export function sameSecret(expected, received) {
  if (typeof expected !== 'string' || typeof received !== 'string') return false
  const expectedBytes = Buffer.from(expected)
  const receivedBytes = Buffer.from(received)
  return (
    expectedBytes.length === receivedBytes.length &&
    timingSafeEqual(expectedBytes, receivedBytes)
  )
}

export function telegramUser(initData, token, now = Date.now()) {
  if (!initData || !token) return null
  const data = new URLSearchParams(initData)
  if (new Set(data.keys()).size !== [...data.keys()].length) return null

  const hash = data.get('hash')
  if (!/^[a-f0-9]{64}$/.test(hash ?? '')) return null

  data.delete('hash')
  data.sort()
  const check = [...data].map(([key, value]) => `${key}=${value}`).join('\n')
  const key = createHmac('sha256', 'WebAppData').update(token).digest()
  const expected = createHmac('sha256', key).update(check).digest('hex')
  if (!sameSecret(expected, hash)) return null

  const timestamp = Number(data.get('auth_date')) * 1000
  const age = now - timestamp
  if (!Number.isFinite(age) || age < -60_000 || age > 24 * 60 * 60_000)
    return null

  try {
    const user = JSON.parse(data.get('user') || 'null')
    if (
      !Number.isSafeInteger(user?.id) ||
      user.id <= 0 ||
      typeof user.first_name !== 'string'
    )
      return null
    return {
      id: user.id,
      name: [user.first_name, user.last_name].filter(Boolean).join(' '),
      username: user.username || null,
      photo:
        typeof user.photo_url === 'string' &&
        user.photo_url.startsWith('https://')
          ? user.photo_url
          : null,
    }
  } catch {
    return null
  }
}

export function telegramApi(token) {
  return async (method, body) => {
    let response
    try {
      response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(6000),
      })
    } catch {
      throw new Error(`Telegram ${method} did not respond`)
    }

    const result = await response.json()
    if (!response.ok || !result.ok)
      throw new Error(`Telegram ${method} failed (${response.status})`)
    return result.result
  }
}
