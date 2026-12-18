const categories = {
  social: 'Социальные сети',
  finances: 'Финансы',
  utilities: 'Утилиты',
  purchases: 'Покупки',
  media: 'Фото и видео',
}

const sitePriceFormat = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

const demoApps = [
  ['sber', 'Сбербанк', 'finances', 149],
  ['chatgpt', 'ChatGPT', 'utilities', 199],
  ['avito', 'Авито', 'purchases', 99],
  ['vk', 'ВКонтакте', 'social', 99],
  ['claude', 'Claude', 'utilities', 179],
  ['ozonbank', 'Ozon Банк', 'finances', 129],
  ['yandexpay', 'Яндекс Пэй', 'finances', 99],
  ['rutube', 'Rutube', 'media', 79],
].map(([id, name, category, price]) => ({
  id,
  name,
  category: categories[category],
  icon: `/app-icons/${id}.svg`,
  price,
}))

async function storeApi(config, path, init) {
  const response = await fetch(`${config.iosstoreOrigin}/api${path}`, {
    ...init,
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok)
    throw new Error(`iOSStore ${path} returned ${response.status}`)
  return response.json()
}

export function createCatalog(config) {
  let cached = []
  let expiresAt = 0

  return async function catalog({ fresh = false } = {}) {
    if (config.demo) return demoApps
    if (!fresh && Date.now() < expiresAt) return cached

    const apps = await storeApi(config, '/apps')
    if (!Array.isArray(apps)) throw new Error('Unexpected iOSStore catalog')

    cached = apps.map((app) => {
      const icon = new URL(app.icon || '/', config.iosstoreOrigin)
      const sourcePrice = String(app.price ?? '').trim()
      const priceKopecks = /^\d{1,9}(?:[.,]\d{1,2})?$/.test(sourcePrice)
        ? Math.round(Number(sourcePrice.replace(',', '.')) * 100)
        : null
      const installable = Boolean(
        app.s3Key && app.bundleIdentifier && app.bundleVersion,
      )
      return {
        id: app.id,
        name: app.name,
        category: categories[app.category] || 'Приложения',
        icon:
          app.icon && icon.origin === config.iosstoreOrigin ? icon.href : null,
        price: installable ? (config.prices.get(app.id) ?? null) : null,
        priceKopecks:
          config.sitePaymentsEnabled && (!installable || !priceKopecks)
            ? null
            : priceKopecks,
        sitePrice:
          !config.paymentsEnabled && priceKopecks !== null
            ? sitePriceFormat.format(priceKopecks / 100)
            : null,
      }
    })
    expiresAt = Date.now() + 30_000
    return cached
  }
}

export async function makeDelivery(config, items) {
  if (config.demo) {
    return {
      url: null,
      expiresAt: null,
      login: 'demo@example.com',
      password: 'Демонстрационные данные',
    }
  }

  const auth = await storeApi(config, '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: config.serviceEmail,
      password: config.servicePassword,
    }),
  })
  if (!auth.accessToken)
    throw new Error('iOSStore did not issue an access token')

  const link = await storeApi(config, '/download-links', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${auth.accessToken}`,
    },
    body: JSON.stringify({ appIds: items.map((item) => item.id) }),
  })
  if (
    !/^\/download\/[a-f0-9]{64}$/.test(link.url) ||
    !(Date.parse(link.expiresAt) > Date.now())
  ) {
    throw new Error('iOSStore returned an invalid installation link')
  }

  return {
    url: new URL(link.url, config.iosstoreOrigin).href,
    expiresAt: link.expiresAt,
  }
}

export async function installationApps(config, token) {
  const data = await storeApi(config, `/downloads/${token}`)
  return data.apps.map((app) => ({
    id: app.id,
    name: app.name,
    manifest: `${config.iosstoreOrigin}/api/downloads/${token}/apps/${encodeURIComponent(app.id)}/manifest.plist`,
  }))
}
