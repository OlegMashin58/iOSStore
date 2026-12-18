import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { createCatalog, installationApps, makeDelivery } from './catalog.mjs'
import { readConfig } from './config.mjs'
import { createOrders, orderView } from './orders.mjs'
import { sameSecret, telegramApi, telegramUser } from './telegram.mjs'
import {
  checkoutToken,
  confirmationUrl,
  matchesPayment,
  validCheckoutToken,
  yookassaApi,
  yookassaRetryLifetime,
} from './yookassa.mjs'

const config = readConfig(process.argv.includes('--demo'))
const db = createOrders(config.database)
const catalog = createCatalog(config)
const tg = telegramApi(config.botToken)
const yookassa = config.yookassa && yookassaApi(config.yookassa)
const demoUser = {
  id: 1,
  name: 'Покупатель',
  username: 'preview_user',
  photo: null,
}
const dist = resolve('dist')
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const deliveries = new Map()

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function json(res, body, status = 200) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

async function readJson(req) {
  const chunks = []
  let length = 0
  for await (const chunk of req) {
    length += chunk.length
    if (length > 128 * 1024) throw new HttpError(413, 'Запрос слишком большой')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new HttpError(400, 'Не удалось прочитать запрос')
  }
}

function authorize(req) {
  if (config.demo) return demoUser
  const data = req.headers.authorization?.match(/^tma (.+)$/)?.[1]
  const user = telegramUser(data, config.botToken)
  if (!user) throw new HttpError(401, 'Откройте мини-приложение из Telegram')
  return user
}

function canPay(order, user, currency, total) {
  return (
    order &&
    order.currency === 'XTR' &&
    config.paymentsEnabled &&
    order.buyer === user &&
    currency === 'XTR' &&
    order.total === total
  )
}

async function webhook(req, res) {
  if (config.demo || !config.botToken)
    throw new HttpError(404, 'Маршрут не найден')
  if (
    !sameSecret(
      config.webhookSecret,
      req.headers['x-telegram-bot-api-secret-token'],
    )
  ) {
    throw new HttpError(403, 'Webhook недоступен')
  }

  const update = await readJson(req)
  const query = update.pre_checkout_query
  const message = update.message
  if (query) {
    const order = db.get(query.invoice_payload)
    const ok = Boolean(
      canPay(order, query.from?.id, query.currency, query.total_amount) &&
      db.reserve(order.id, query.id),
    )
    await tg('answerPreCheckoutQuery', {
      pre_checkout_query_id: query.id,
      ok,
      ...(ok
        ? {}
        : { error_message: 'Заказ недоступен. Проверьте раздел «Заказы».' }),
    })
  } else if (message?.successful_payment) {
    const payment = message.successful_payment
    const order = db.get(payment.invoice_payload)
    if (
      order &&
      order.currency === 'XTR' &&
      order.checkout_id &&
      order.buyer === message.from?.id &&
      payment.currency === 'XTR' &&
      order.total === payment.total_amount &&
      typeof payment.telegram_payment_charge_id === 'string'
    ) {
      if (
        !db.complete(order.id, payment.telegram_payment_charge_id) &&
        order.charge_id !== payment.telegram_payment_charge_id
      ) {
        console.error(
          `Additional Telegram payment reported for order ${order.id}`,
        )
      }
    }
  } else if (message?.refunded_payment) {
    const payment = message.refunded_payment
    if (payment.currency === 'XTR')
      db.refund(payment.invoice_payload, payment.telegram_payment_charge_id)
  } else if (
    message?.chat?.type === 'private' &&
    /^\/start(?:@\w+)?(?:\s|$)/.test(message.text ?? '')
  ) {
    const orderId = /^\/start(?:@\w+)?\s+order_([a-f0-9-]+)$/i.exec(
      message.text,
    )?.[1]
    const order = orderId && uuid.test(orderId) ? db.get(orderId) : null
    if (
      order &&
      order.buyer === message.from?.id &&
      order.buyer === message.chat.id
    ) {
      await tg(
        'sendMessage',
        telegramOrderMessage(
          order,
          order.status === 'completed'
            ? 'Оплата подтверждена. Ссылки на установку доступны в заказе.'
            : 'Откройте заказ, чтобы проверить статус оплаты.',
        ),
      )
      return json(res, { ok: true })
    }
    await tg('sendMessage', {
      chat_id: message.chat.id,
      text: 'Откройте каталог приложений для iPhone.',
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Открыть каталог', web_app: { url: config.appUrl } }],
        ],
      },
    })
  } else if (
    message?.chat?.type === 'private' &&
    /^\/paysupport(?:@\w+)?(?:\s|$)/.test(message.text ?? '')
  ) {
    await tg('sendMessage', {
      chat_id: message.chat.id,
      text: config.links.support
        ? `Поддержка по оплате\n${config.links.support}`
        : 'Поддержка по оплате пока недоступна.',
    })
  }

  return json(res, { ok: true })
}

async function checkout(req, res, user) {
  if (!config.sitePaymentsEnabled && !config.paymentsEnabled)
    throw new HttpError(503, 'Оплата пока недоступна')
  const { appIds, requestId, expectedTotal, expectedCurrency } =
    (await readJson(req)) ?? {}
  if (
    typeof requestId !== 'string' ||
    !uuid.test(requestId) ||
    !Number.isSafeInteger(expectedTotal) ||
    !Array.isArray(appIds) ||
    appIds.length < 1 ||
    !appIds.every((id) => typeof id === 'string') ||
    new Set(appIds).size !== appIds.length
  ) {
    throw new HttpError(400, 'Проверьте выбранные приложения')
  }

  let order = db.byRequest(user.id, requestId)
  const currency =
    order?.currency ?? (config.sitePaymentsEnabled ? 'RUB' : 'XTR')
  if ((expectedCurrency ?? 'XTR') !== currency) {
    throw new HttpError(409, 'Способ оплаты изменился. Обновите каталог.')
  }
  if (!order) {
    const available = new Map(
      (await catalog({ fresh: true })).map((app) => [app.id, app]),
    )
    const items = appIds.map((id) => available.get(id))
    const amounts = items.map((app) =>
      currency === 'RUB' ? app?.priceKopecks : app?.price,
    )
    if (amounts.some((amount) => !Number.isSafeInteger(amount) || amount <= 0))
      throw new HttpError(409, 'Некоторые приложения больше недоступны')
    if (amounts.reduce((sum, amount) => sum + amount, 0) !== expectedTotal) {
      throw new HttpError(
        409,
        'Цена изменилась. Обновите каталог и проверьте сумму.',
      )
    }
    order = db.create(user.id, requestId, items, currency)
  }
  if (
    order.total !== expectedTotal ||
    order.items.length !== appIds.length ||
    !order.items.every((item) => appIds.includes(item.id))
  ) {
    throw new HttpError(409, 'Состав заказа изменился. Оформите новый заказ.')
  }

  return json(res, orderView(order), 201)
}

async function invoice(res, order) {
  if (order.status !== 'pending')
    throw new HttpError(409, 'Этот заказ уже закрыт')
  if (order.currency === 'RUB') {
    if (!config.sitePaymentsEnabled)
      throw new HttpError(503, 'Оплата пока недоступна')
    if (
      !validCheckoutToken(
        order,
        checkoutToken(order, config.webhookSecret),
        config.webhookSecret,
      )
    ) {
      throw new HttpError(409, 'Срок ссылки на оплату истёк')
    }
    return json(res, { url: websiteCheckoutUrl(order).href })
  }
  if (!config.paymentsEnabled)
    throw new HttpError(503, 'Оплата пока недоступна')
  if (config.demo) {
    return json(res, { url: null })
  }

  const url =
    order.invoice ||
    (await tg('createInvoiceLink', {
      title: 'Приложения iOS Store',
      description: [...order.items.map((item) => item.name).join(', ')]
        .slice(0, 250)
        .join(''),
      payload: order.id,
      currency: 'XTR',
      prices: [{ label: 'Приложения iOS Store', amount: order.total }],
    }))
  const current = db.saveInvoice(order.id, url)
  if (current.status !== 'pending')
    throw new HttpError(409, 'Этот заказ уже закрыт')
  return json(res, { url: current.invoice })
}

function websiteCheckoutUrl(order) {
  return new URL(
    `checkout/${checkoutToken(order, config.webhookSecret)}`,
    config.appUrl,
  )
}

function telegramOrderMessage(order, text) {
  const url = new URL(config.appUrl)
  url.searchParams.set('order', order.id)
  return {
    chat_id: order.buyer,
    text,
    reply_markup: {
      inline_keyboard: [
        [{ text: 'Открыть заказ', web_app: { url: url.href } }],
      ],
    },
  }
}

function websiteView(order) {
  const botUrl = config.links.bot && new URL(config.links.bot)
  botUrl?.searchParams.set('start', `order_${order.id}`)
  return {
    order: orderView(order),
    telegramUrl: botUrl?.href,
    termsUrl: config.links.terms,
    privacyUrl: config.links.privacy,
    supportUrl: config.links.support,
    paymentStarted: Boolean(order.provider_payment_id),
    paymentEnabled: config.sitePaymentsEnabled,
  }
}

function recordWebPayment(order, payment) {
  const current = db.get(order.id)
  if (!uuid.test(payment.id ?? '') || !matchesPayment(current, payment)) {
    throw new Error('YooKassa payment does not match the order')
  }
  if (
    current.status !== 'pending' ||
    !db.bindWebPayment(current.id, payment.id)
  )
    return db.get(current.id)

  if (
    payment.status === 'succeeded' &&
    payment.paid === true &&
    db.completeWebPayment(current.id, payment.id)
  ) {
    void tg(
      'sendMessage',
      telegramOrderMessage(
        current,
        'Оплата подтверждена. Ссылки на установку доступны в заказе.',
      ),
    ).catch(() =>
      console.error(`Telegram order notification failed for ${current.id}`),
    )
  } else if (payment.status === 'canceled') {
    db.cancelWebPayment(current.id, payment.id)
  }
  return db.get(current.id)
}

async function websiteCheckout(res, token, pay) {
  let order = db.get(token.split('.')[0])
  if (!validCheckoutToken(order, token, config.webhookSecret)) {
    throw new HttpError(404, 'Ссылка на оплату недействительна или истекла')
  }
  if (
    !yookassa ||
    order.status !== 'pending' ||
    (!pay && !order.provider_payment_id)
  ) {
    return json(res, websiteView(order))
  }
  if (pay && !config.sitePaymentsEnabled)
    throw new HttpError(503, 'Оплата пока недоступна')

  let payment
  if (order.provider_payment_id) {
    payment = await yookassa.get(order.provider_payment_id)
  } else {
    if (
      order.checkout_at &&
      Date.now() - order.checkout_at > yookassaRetryLifetime
    ) {
      throw new HttpError(409, 'Уточните статус оплаты у поддержки')
    }
    if (!db.startWebPayment(order.id))
      throw new HttpError(409, 'Этот заказ уже закрыт')
    const returnUrl = websiteCheckoutUrl(order)
    returnUrl.searchParams.set('return', '1')
    payment = await yookassa.create(order, returnUrl.href)
  }

  order = recordWebPayment(order, payment)
  return json(res, {
    ...websiteView(order),
    confirmationUrl:
      pay && order.status === 'pending' ? confirmationUrl(payment) : null,
  })
}

async function yookassaWebhook(req, res) {
  if (!yookassa) throw new HttpError(404, 'Маршрут не найден')
  const event = await readJson(req)
  const paymentId = event?.object?.id
  const orderId = event?.object?.metadata?.order_id
  if (
    ['payment.succeeded', 'payment.canceled'].includes(event?.event) &&
    uuid.test(paymentId ?? '')
  ) {
    const order =
      db.byWebPayment(paymentId) ??
      (uuid.test(orderId ?? '') ? db.get(orderId) : null)
    if (
      order?.currency === 'RUB' &&
      order.status === 'pending' &&
      order.checkout_at &&
      (!order.provider_payment_id || order.provider_payment_id === paymentId)
    ) {
      recordWebPayment(order, await yookassa.get(paymentId))
    }
  }
  return json(res, { ok: true })
}

async function delivery(res, order) {
  if (order.status !== 'completed')
    throw new HttpError(409, 'Ссылка доступна после оплаты')
  if (config.demo) return json(res, await makeDelivery(config, order.items))
  if (
    !config.serviceEmail ||
    !config.servicePassword ||
    (order.currency === 'XTR' &&
      (!config.accountLogin || !config.accountPassword))
  ) {
    throw new HttpError(
      503,
      'Выдача временно недоступна. Обратитесь в поддержку.',
    )
  }

  if (!(Date.parse(order.delivery_expires) > Date.now() + 30_000)) {
    if (!deliveries.has(order.id)) {
      deliveries.set(
        order.id,
        makeDelivery(config, order.items)
          .then(({ url, expiresAt }) => {
            if (!db.saveDelivery(order.id, url, expiresAt))
              throw new HttpError(409, 'Доступ к заказу изменился')
          })
          .finally(() => deliveries.delete(order.id)),
      )
    }
    await deliveries.get(order.id)
  }

  const current = db.get(order.id)
  if (current.status !== 'completed')
    throw new HttpError(409, 'Доступ к заказу изменился')
  return json(res, {
    url:
      order.currency === 'RUB'
        ? new URL(
            `install/${current.delivery_url.split('/').at(-1)}`,
            config.appUrl,
          ).href
        : current.delivery_url,
    expiresAt: current.delivery_expires,
    login: order.currency === 'XTR' ? config.accountLogin : null,
    password: order.currency === 'XTR' ? config.accountPassword : null,
  })
}

async function api(req, res, path) {
  const method = req.method
  if (method === 'GET' && path === '/api/store') {
    const apps = await catalog()
    const currency = config.sitePaymentsEnabled ? 'RUB' : 'XTR'
    return json(res, {
      apps,
      demo: config.demo,
      links: config.links,
      currency,
      paymentsEnabled:
        currency === 'RUB'
          ? apps.some((app) => app.priceKopecks > 0)
          : config.paymentsEnabled && apps.some((app) => app.price !== null),
    })
  }
  if (method === 'POST' && path === '/api/telegram/webhook')
    return webhook(req, res)
  if (method === 'POST' && path === '/api/yookassa/webhook')
    return yookassaWebhook(req, res)
  const webRoute = path.match(
    /^\/api\/web-checkout\/([a-f0-9-]{36}\.[\w-]{43})(\/pay)?$/i,
  )
  if (webRoute && method === (webRoute[2] ? 'POST' : 'GET')) {
    return websiteCheckout(res, webRoute[1], Boolean(webRoute[2]))
  }
  const installRoute = path.match(/^\/api\/install\/([a-f0-9]{64})$/)
  if (method === 'GET' && installRoute)
    return json(res, await installationApps(config, installRoute[1]))

  const user = authorize(req)
  if (method === 'GET' && path === '/api/me') return json(res, user)
  if (method === 'GET' && path === '/api/orders')
    return json(res, db.list(user.id).map(orderView))
  if (method === 'POST' && path === '/api/orders')
    return checkout(req, res, user)

  const route = path.match(
    /^\/api\/orders\/([a-f0-9-]+)\/(invoice|cancel|delivery|demo-pay)$/,
  )
  if (method !== 'POST' || !route || !uuid.test(route[1]))
    throw new HttpError(404, 'Маршрут не найден')
  const [, id, action] = route
  const order = db.get(id)
  if (order?.buyer !== user.id) throw new HttpError(404, 'Заказ не найден')

  if (action === 'invoice') return invoice(res, order)
  if (action === 'delivery') return delivery(res, order)
  if (action === 'cancel') {
    if (order.status !== 'cancelled' && !db.cancel(id))
      throw new HttpError(409, 'Заказ уже оплачен или оплата обрабатывается')
    return json(res, orderView(db.get(id)))
  }
  if (config.demo && action === 'demo-pay') {
    if (order.status !== 'completed' && !db.complete(id, `demo-${id}`))
      throw new HttpError(409, 'Этот заказ уже закрыт')
    return json(res, orderView(db.get(id)))
  }
  throw new HttpError(404, 'Маршрут не найден')
}

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
}

function staticFile(req, res, path) {
  if (req.method !== 'GET' && req.method !== 'HEAD')
    throw new HttpError(405, 'Метод недоступен')
  const checkoutPage = /^\/checkout\/[a-f0-9-]{36}\.[\w-]{43}$/i.test(path)
  const installPage = /^\/install\/[a-f0-9]{64}$/.test(path)
  const file = resolve(
    dist,
    path === '/' || checkoutPage || installPage ? 'index.html' : `.${path}`,
  )
  if (
    !file.startsWith(`${dist}${sep}`) ||
    !statSync(file, { throwIfNoEntry: false })?.isFile()
  ) {
    throw new HttpError(404, 'Страница не найдена')
  }
  res.writeHead(200, {
    'Content-Type': contentTypes[extname(file)] || 'application/octet-stream',
    'Cache-Control':
      checkoutPage || installPage
        ? 'no-store'
        : path.startsWith('/assets/')
          ? 'public, max-age=31536000, immutable'
          : 'no-cache',
  })
  if (req.method === 'HEAD') return res.end()
  return createReadStream(file).pipe(res)
}

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    if (path.startsWith('/api/')) return await api(req, res, path)
    if (vite) return vite.middlewares(req, res)
    return staticFile(req, res, path)
  } catch (error) {
    if (error instanceof HttpError)
      return json(res, { error: error.message }, error.status)
    console.error(error.message)
    return json(
      res,
      { error: 'Сервис временно недоступен. Попробуйте ещё раз.' },
      503,
    )
  }
})

const vite = config.demo
  ? await (
      await import('vite')
    ).createServer({
      server: { middlewareMode: true, hmr: { server } },
      appType: 'spa',
    })
  : null

server.listen(config.port, config.host, () => {
  console.log(
    `iOS Store Mini App · http://${config.host}:${config.port}${config.demo ? ' (demo)' : ''}`,
  )
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    void vite?.close()
    server.close(() => db.close())
  })
}
