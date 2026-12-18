import { createHmac } from 'node:crypto'
import { sameSecret } from './telegram.mjs'

const checkoutLifetime = 48 * 60 * 60_000
export const yookassaRetryLifetime = 24 * 60 * 60_000
const apiOrigin = 'https://api.yookassa.ru/v3/payments'
const hosts = ['yookassa.ru', 'yoomoney.ru']

function amountValue(kopecks) {
  return `${Math.trunc(kopecks / 100)}.${String(kopecks % 100).padStart(2, '0')}`
}

export function checkoutToken(order, secret) {
  const digest = createHmac('sha256', secret)
    .update(`yookassa-checkout:${order.id}:${order.buyer}:${order.created_at}`)
    .digest('base64url')
  return `${order.id}.${digest}`
}

export function validCheckoutToken(order, token, secret, now = Date.now()) {
  return Boolean(
    order?.currency === 'RUB' &&
    secret &&
    now - order.created_at < checkoutLifetime &&
    sameSecret(checkoutToken(order, secret), token),
  )
}

export function matchesPayment(order, payment) {
  return (
    order.currency === 'RUB' &&
    payment.test === false &&
    payment.metadata?.order_id === order.id &&
    payment.amount?.currency === 'RUB' &&
    payment.amount?.value === amountValue(order.total) &&
    (!order.provider_payment_id || payment.id === order.provider_payment_id)
  )
}

export function confirmationUrl(payment) {
  const value = payment.confirmation?.confirmation_url
  if (typeof value !== 'string') return null
  const url = new URL(value)
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    !hosts.some(
      (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
    )
  )
    return null
  return url.href
}

export function yookassaApi(credentials) {
  async function request(path, body, key) {
    const response = await fetch(`${apiOrigin}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Basic ${Buffer.from(`${credentials.shopId}:${credentials.secretKey}`).toString('base64')}`,
        ...(body
          ? { 'Content-Type': 'application/json', 'Idempotence-Key': key }
          : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok)
      throw new Error(`YooKassa API returned ${response.status}`)
    return response.json()
  }

  return {
    get: (id) => request(`/${encodeURIComponent(id)}`),
    create: (order, returnUrl) =>
      request(
        '',
        {
          amount: { value: amountValue(order.total), currency: 'RUB' },
          capture: true,
          confirmation: { type: 'redirect', return_url: returnUrl },
          description: `iOS Store · заказ ${order.id}`,
          metadata: { order_id: order.id },
        },
        order.id,
      ),
  }
}
