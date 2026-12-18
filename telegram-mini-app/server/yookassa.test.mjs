import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  checkoutToken,
  confirmationUrl,
  matchesPayment,
  validCheckoutToken,
  yookassaApi,
} from './yookassa.mjs'

const order = {
  id: 'rub-order',
  buyer: 12,
  created_at: 1700000000000,
  currency: 'RUB',
  total: 15015,
}
const secret = 'fixture-webhook-secret'
const confirmed = {
  id: 'payment-id',
  test: false,
  amount: { value: '150.15', currency: 'RUB' },
  metadata: { order_id: order.id },
}

test('website checkout token is bound to the identity and expires', () => {
  const token = checkoutToken(order, secret)
  assert.equal(validCheckoutToken(order, token, secret, order.created_at), true)
  assert.equal(
    validCheckoutToken(
      { ...order, buyer: 13 },
      token,
      secret,
      order.created_at,
    ),
    false,
  )
  assert.equal(
    validCheckoutToken(order, token, 'wrong-secret', order.created_at),
    false,
  )
  assert.equal(
    validCheckoutToken(
      order,
      token,
      secret,
      order.created_at + 48 * 60 * 60_000,
    ),
    false,
  )
})

test('test payments and mismatched provider details cannot fulfill the order', () => {
  assert.equal(matchesPayment(order, confirmed), true)
  assert.equal(matchesPayment(order, { ...confirmed, test: true }), false)
  assert.equal(
    matchesPayment(order, {
      ...confirmed,
      amount: { value: '150.00', currency: 'RUB' },
    }),
    false,
  )
  assert.equal(
    matchesPayment(order, {
      ...confirmed,
      metadata: { order_id: 'another-order' },
    }),
    false,
  )
  assert.equal(
    matchesPayment(
      { ...order, provider_payment_id: 'another-payment' },
      confirmed,
    ),
    false,
  )
  assert.equal(
    confirmationUrl({
      confirmation: { confirmation_url: 'https://yookassa.ru/pay' },
    }),
    'https://yookassa.ru/pay',
  )
  assert.equal(
    confirmationUrl({
      confirmation: { confirmation_url: 'https://yookassa.ru.example.net/pay' },
    }),
    null,
  )
})

test('payment creation uses the server order for amount and idempotency', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () =>
    Response.json(confirmed),
  )
  const yookassa = yookassaApi({ shopId: '123', secretKey: 'fixture-key' })
  await yookassa.create(order, 'https://example.com/checkout?return=1')
  const [url, options] = mock.mock.calls[0].arguments
  assert.equal(url, 'https://api.yookassa.ru/v3/payments')
  assert.equal(options.headers['Idempotence-Key'], order.id)
  const body = JSON.parse(options.body)
  assert.deepEqual(body.amount, { value: '150.15', currency: 'RUB' })
  assert.equal(
    body.confirmation.return_url,
    'https://example.com/checkout?return=1',
  )
  assert.equal(body.metadata.order_id, order.id)
})
