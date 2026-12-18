import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createOrders, orderView } from './orders.mjs'

const app = { id: 'sber', name: 'Сбербанк', price: 149 }

test('checkout is idempotent and orders are isolated by their buyer', (t) => {
  const orders = createOrders(':memory:')
  t.after(() => orders.close())
  const order = orders.create(123, 'checkout-key', [app])
  assert.equal(orders.create(123, 'checkout-key', [app]).id, order.id)
  assert.notEqual(orders.create(456, 'checkout-key', [app]).id, order.id)
  assert.deepEqual(
    orders.list(123).map(({ id }) => id),
    [order.id],
  )
  assert.equal(orderView(order).total, 149)
  assert.equal(Object.hasOwn(orderView(order), 'charge_id'), false)
})

test('one approved checkout can complete an order and retain its charge', (t) => {
  const orders = createOrders(':memory:')
  t.after(() => orders.close())
  const { id } = orders.create(123, 'checkout-key', [app])
  const now = Date.now()
  assert.equal(orders.reserve(id, 'query_1', now), true)
  assert.equal(orders.reserve(id, 'query_1', now), true)
  assert.equal(orders.reserve(id, 'query_2', now), false)
  assert.equal(orders.cancel(id, now), false)
  assert.equal(orders.get(id).status, 'pending')
  assert.equal(orders.complete(id, 'charge_1'), true)
  assert.equal(orders.complete(id, 'charge_1'), false)
  assert.equal(orders.complete(id, 'charge_2'), false)
  assert.equal(orders.get(id).charge_id, 'charge_1')
  assert.equal(orders.get(id).status, 'completed')
  assert.equal(orders.cancel(id), false)
  assert.equal(orders.refund(id, 'charge_1'), true)
  assert.equal(orders.get(id).status, 'cancelled')
})

test('a cancelled unpaid order cannot be paid or issued', (t) => {
  const orders = createOrders(':memory:')
  t.after(() => orders.close())
  const { id } = orders.create(123, 'checkout-key', [app])
  assert.equal(orders.cancel(id), true)
  assert.equal(orders.reserve(id, 'query_1'), false)
  assert.equal(orders.complete(id, 'charge_1'), false)
  assert.equal(
    orders.saveDelivery(
      id,
      'https://example.com/download',
      new Date().toISOString(),
    ),
    false,
  )
})

test('a web payment binds one provider id and completes only that checkout', (t) => {
  const orders = createOrders(':memory:')
  t.after(() => orders.close())
  const order = orders.create(
    123,
    'web-key',
    [{ ...app, priceKopecks: 15015 }],
    'RUB',
  )
  assert.equal(order.total, 15015)
  assert.equal(orderView(order).currency, 'RUB')
  assert.equal(orders.reserve(order.id, 'stars-query'), false)
  assert.equal(orders.bindWebPayment(order.id, 'first'), false)
  assert.equal(orders.startWebPayment(order.id), true)
  assert.equal(orders.cancel(order.id), false)
  assert.equal(orders.bindWebPayment(order.id, 'first'), true)
  assert.equal(orders.bindWebPayment(order.id, 'second'), false)
  assert.equal(orders.byWebPayment('first').id, order.id)
  assert.equal(orders.completeWebPayment(order.id, 'second'), false)
  assert.equal(orders.completeWebPayment(order.id, 'first'), true)
  assert.equal(orders.completeWebPayment(order.id, 'first'), false)
  assert.equal(orders.get(order.id).status, 'completed')
})
