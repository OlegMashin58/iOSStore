import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const paymentHoldMs = 10 * 60_000

function parseOrder(row) {
  return row && { ...row, items: JSON.parse(row.items) }
}

export function orderView(order) {
  return {
    id: order.id,
    items: order.items,
    total: order.total,
    currency: order.currency,
    status: order.status,
    createdAt: new Date(order.created_at).toISOString(),
  }
}

export function createOrders(path) {
  if (path !== ':memory:')
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      buyer INTEGER NOT NULL,
      request_id TEXT NOT NULL,
      items TEXT NOT NULL,
      total INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'XTR',
      status TEXT NOT NULL CHECK (status IN ('pending', 'cancelled', 'completed')),
      created_at INTEGER NOT NULL,
      invoice TEXT,
      checkout_id TEXT,
      checkout_at INTEGER,
      charge_id TEXT UNIQUE,
      provider_payment_id TEXT,
      delivery_url TEXT,
      delivery_expires TEXT,
      UNIQUE (buyer, request_id)
    );
    CREATE INDEX IF NOT EXISTS orders_buyer ON orders(buyer, created_at DESC);
  `)
  const columns = new Set(
    db
      .prepare('PRAGMA table_info(orders)')
      .all()
      .map(({ name }) => name),
  )
  if (!columns.has('currency'))
    db.exec(
      "ALTER TABLE orders ADD COLUMN currency TEXT NOT NULL DEFAULT 'XTR'",
    )
  if (!columns.has('provider_payment_id'))
    db.exec('ALTER TABLE orders ADD COLUMN provider_payment_id TEXT')
  db.exec(
    'CREATE UNIQUE INDEX IF NOT EXISTS orders_provider_payment ON orders(provider_payment_id)',
  )

  const get = db.prepare('SELECT * FROM orders WHERE id = ?')
  const byWebPayment = db.prepare(
    'SELECT * FROM orders WHERE provider_payment_id = ?',
  )
  const byRequest = db.prepare(
    'SELECT * FROM orders WHERE buyer = ? AND request_id = ?',
  )
  const list = db.prepare(
    'SELECT * FROM orders WHERE buyer = ? ORDER BY created_at DESC',
  )
  const insert = db.prepare(`
    INSERT INTO orders (id, buyer, request_id, items, total, currency, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'pending', ?) ON CONFLICT (buyer, request_id) DO NOTHING
  `)
  const invoice = db.prepare(
    `UPDATE orders SET invoice = ? WHERE id = ? AND currency = 'XTR' AND status = 'pending' AND invoice IS NULL`,
  )
  const cancel = db.prepare(`
    UPDATE orders SET status = 'cancelled'
    WHERE id = ? AND status = 'pending' AND (checkout_at IS NULL OR (currency = 'XTR' AND checkout_at < ?))
  `)
  const reserve = db.prepare(`
    UPDATE orders SET checkout_id = ?, checkout_at = ?
    WHERE id = ? AND currency = 'XTR' AND status = 'pending' AND (checkout_id = ? OR checkout_at IS NULL OR checkout_at < ?)
  `)
  const complete = db.prepare(`
    UPDATE orders SET status = 'completed', charge_id = ?
    WHERE id = ? AND currency = 'XTR' AND charge_id IS NULL AND (status = 'pending' OR checkout_id IS NOT NULL)
  `)
  const refund = db.prepare(`
    UPDATE orders SET status = 'cancelled' WHERE id = ? AND currency = 'XTR' AND charge_id = ? AND status = 'completed'
  `)
  const startWebPayment = db.prepare(`
    UPDATE orders SET checkout_at = COALESCE(checkout_at, ?)
    WHERE id = ? AND currency = 'RUB' AND status = 'pending'
  `)
  const bindWebPayment = db.prepare(`
    UPDATE orders SET provider_payment_id = ?
    WHERE id = ? AND currency = 'RUB' AND status = 'pending' AND checkout_at IS NOT NULL
      AND (provider_payment_id IS NULL OR provider_payment_id = ?)
  `)
  const completeWebPayment = db.prepare(`
    UPDATE orders SET status = 'completed', charge_id = provider_payment_id
    WHERE id = ? AND currency = 'RUB' AND provider_payment_id = ? AND status = 'pending'
  `)
  const cancelWebPayment = db.prepare(`
    UPDATE orders SET status = 'cancelled'
    WHERE id = ? AND currency = 'RUB' AND provider_payment_id = ? AND status = 'pending'
  `)
  const delivery = db.prepare(`
    UPDATE orders SET delivery_url = ?, delivery_expires = ? WHERE id = ? AND status = 'completed'
  `)

  return {
    list: (buyer) => list.all(buyer).map(parseOrder),
    get: (id) => parseOrder(get.get(id)),
    byWebPayment: (id) => parseOrder(byWebPayment.get(id)),
    byRequest: (buyer, requestId) =>
      parseOrder(byRequest.get(buyer, requestId)),
    create(buyer, requestId, items, currency = 'XTR') {
      const total = items.reduce(
        (sum, item) =>
          sum + (currency === 'RUB' ? item.priceKopecks : item.price),
        0,
      )
      insert.run(
        randomUUID(),
        buyer,
        requestId,
        JSON.stringify(items),
        total,
        currency,
        Date.now(),
      )
      return parseOrder(byRequest.get(buyer, requestId))
    },
    saveInvoice(id, url) {
      invoice.run(url, id)
      return get.get(id)
    },
    cancel: (id, now = Date.now()) =>
      Boolean(cancel.run(id, now - paymentHoldMs).changes),
    reserve: (id, checkoutId, now = Date.now()) =>
      Boolean(
        reserve.run(checkoutId, now, id, checkoutId, now - paymentHoldMs)
          .changes,
      ),
    complete: (id, chargeId) => Boolean(complete.run(chargeId, id).changes),
    refund: (id, chargeId) => Boolean(refund.run(id, chargeId).changes),
    startWebPayment: (id, now = Date.now()) =>
      Boolean(startWebPayment.run(now, id).changes),
    bindWebPayment: (id, paymentId) =>
      Boolean(bindWebPayment.run(paymentId, id, paymentId).changes),
    completeWebPayment: (id, paymentId) =>
      Boolean(completeWebPayment.run(id, paymentId).changes),
    cancelWebPayment: (id, paymentId) =>
      Boolean(cancelWebPayment.run(id, paymentId).changes),
    saveDelivery: (id, url, expiresAt) =>
      Boolean(delivery.run(url, expiresAt, id).changes),
    close: () => db.close(),
  }
}
