import { resolve } from 'node:path'

function httpsUrl(value, name) {
  if (!value) return null
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error(`${name} must be an HTTPS URL`)
  }
  return url.href
}

export function readConfig(demo, env = process.env) {
  const port = Number(env.PORT || 5175)
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('Invalid PORT')

  const parsedAppUrl = httpsUrl(env.MINI_APP_URL, 'MINI_APP_URL')
  const appUrl = parsedAppUrl ? new URL(parsedAppUrl) : null
  const botToken = env.TELEGRAM_BOT_TOKEN
  const webhookSecret = env.TELEGRAM_WEBHOOK_SECRET
  if (!demo && !appUrl) throw new Error('Set MINI_APP_URL')
  if (
    appUrl &&
    (appUrl.search || appUrl.hash || !appUrl.pathname.endsWith('/'))
  ) {
    throw new Error('MINI_APP_URL must end in / and have no query or fragment')
  }
  if (
    !demo &&
    (botToken || webhookSecret) &&
    (!/^\d+:[A-Za-z0-9_-]+$/.test(botToken ?? '') ||
      !/^[\w-]{16,256}$/.test(webhookSecret ?? ''))
  ) {
    throw new Error('Set both TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET')
  }

  const iosstoreOrigin = new URL(
    httpsUrl(env.IOSSTORE_ORIGIN || 'https://1osstore.ru', 'IOSSTORE_ORIGIN'),
  ).origin
  const prices = JSON.parse(env.APP_PRICES_STARS || '{}')
  if (
    !prices ||
    Array.isArray(prices) ||
    typeof prices !== 'object' ||
    !Object.values(prices).every(
      (price) => Number.isSafeInteger(price) && price > 0,
    )
  ) {
    throw new Error(
      'APP_PRICES_STARS must map catalog IDs to positive integer Stars prices',
    )
  }

  const links = {
    video: httpsUrl(env.VIDEO_URL, 'VIDEO_URL'),
    guide: httpsUrl(env.GUIDE_URL || `${iosstoreOrigin}/guide`, 'GUIDE_URL'),
    terms: httpsUrl(env.TERMS_URL, 'TERMS_URL'),
    privacy: httpsUrl(env.PRIVACY_URL, 'PRIVACY_URL'),
    about: httpsUrl(env.ABOUT_URL || iosstoreOrigin, 'ABOUT_URL'),
    support: httpsUrl(env.SUPPORT_URL, 'SUPPORT_URL'),
    bot: httpsUrl(env.TELEGRAM_BOT_URL, 'TELEGRAM_BOT_URL'),
  }
  const serviceEmail = env.IOSSTORE_SERVICE_EMAIL
  const servicePassword = env.IOSSTORE_SERVICE_PASSWORD
  const accountLogin = env.DELIVERY_ACCOUNT_LOGIN
  const accountPassword = env.DELIVERY_ACCOUNT_PASSWORD
  const yookassa =
    env.YOOKASSA_SHOP_ID && env.YOOKASSA_SECRET_KEY
      ? { shopId: env.YOOKASSA_SHOP_ID, secretKey: env.YOOKASSA_SECRET_KEY }
      : null
  if (yookassa && !/^\d+$/.test(yookassa.shopId))
    throw new Error('Invalid YOOKASSA_SHOP_ID')
  const sitePaymentsEnabled =
    !demo &&
    Boolean(
      yookassa &&
      botToken &&
      webhookSecret &&
      links.bot &&
      links.terms &&
      links.privacy &&
      links.support &&
      serviceEmail &&
      servicePassword,
    )
  const paymentsEnabled =
    demo ||
    Boolean(
      botToken &&
      webhookSecret &&
      Object.keys(prices).length > 0 &&
      links.terms &&
      links.privacy &&
      links.support &&
      serviceEmail &&
      servicePassword &&
      accountLogin &&
      accountPassword,
    )

  return {
    demo,
    port,
    host: demo ? '127.0.0.1' : env.HOST || '127.0.0.1',
    database: resolve(
      env.DATA_DIR || 'data',
      demo ? 'demo.sqlite' : 'store.sqlite',
    ),
    appUrl: appUrl?.href,
    botToken,
    webhookSecret,
    iosstoreOrigin,
    prices: new Map(Object.entries(prices)),
    links,
    serviceEmail,
    servicePassword,
    accountLogin,
    accountPassword,
    yookassa,
    sitePaymentsEnabled,
    paymentsEnabled,
  }
}
