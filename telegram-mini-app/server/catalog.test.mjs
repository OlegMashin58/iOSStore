import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCatalog } from './catalog.mjs'

test('catalog prices in kopecks stay separate from Telegram Stars', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json([
      {
        id: 'priced',
        name: 'По цене',
        price: '150,15',
        s3Key: 'app.ipa',
        bundleIdentifier: 'store.app',
        bundleVersion: '1',
      },
      { id: 'plain', name: 'По каталогу', price: '0.10' },
      { id: 'unknown', name: 'Без цены', price: 'по запросу' },
    ]),
  )

  const config = {
    iosstoreOrigin: 'https://example.com',
    prices: new Map([
      ['priced', 12],
      ['plain', 50],
    ]),
  }
  const preview = await createCatalog(config)()
  assert.deepEqual(
    preview.map(({ priceKopecks }) => priceKopecks),
    [15015, 10, null],
  )
  assert.deepEqual(
    preview.map(({ price }) => price),
    [12, null, null],
  )
  assert.match(preview[0].sitePrice, /150,15\s*₽/)

  const live = await createCatalog({ ...config, paymentsEnabled: true })()
  assert.equal(live[0].price, 12)
  assert.equal(live[0].sitePrice, null)
})
