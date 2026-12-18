import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { test } from 'node:test'
import { telegramUser } from './telegram.mjs'

const token = '12345:test-token'
const now = Date.UTC(2026, 10, 4, 12)

function signedData(date) {
  const data = new URLSearchParams({
    auth_date: String(date / 1000),
    user: JSON.stringify({ id: 123, first_name: 'Покупатель' }),
  })
  const key = createHmac('sha256', 'WebAppData').update(token).digest()
  const hash = createHmac('sha256', key)
    .update([...data].map(([key, value]) => `${key}=${value}`).join('\n'))
    .digest('hex')
  data.set('hash', hash)
  return data
}

test('Telegram identity requires valid, current, unambiguous init data', () => {
  const data = signedData(now)
  assert.equal(telegramUser(data.toString(), token, now)?.id, 123)
  assert.equal(telegramUser(data.toString(), 'different-token', now), null)
  assert.equal(
    telegramUser(signedData(now - 25 * 60 * 60_000).toString(), token, now),
    null,
  )
  assert.equal(telegramUser(`${data.toString()}&auth_date=0`, token, now), null)
  data.set('user', JSON.stringify({ id: 456, first_name: 'Покупатель' }))
  assert.equal(telegramUser(data.toString(), token, now), null)
})
