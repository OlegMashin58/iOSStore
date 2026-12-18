import { readConfig } from './config.mjs'
import { telegramApi } from './telegram.mjs'

const config = readConfig(false)
if (!config.botToken || !config.webhookSecret)
  throw new Error('Telegram bot is not configured')
const tg = telegramApi(config.botToken)
const bot = await tg('getMe', {})
const url = new URL('api/telegram/webhook', config.appUrl).href
const current = await tg('getWebhookInfo', {})
if (current.url && current.url !== url) {
  throw new Error(
    'This bot already has a webhook registered at a different address',
  )
}
await tg('setWebhook', {
  url,
  secret_token: config.webhookSecret,
  allowed_updates: ['message', 'pre_checkout_query'],
})
await tg('setChatMenuButton', {
  menu_button: {
    type: 'web_app',
    text: 'Каталог',
    web_app: { url: config.appUrl },
  },
})
const registered = await tg('getWebhookInfo', {})
const menu = await tg('getChatMenuButton', {})
if (registered.url !== url || menu.web_app?.url !== config.appUrl)
  throw new Error('Telegram launch configuration was not confirmed')
console.log(`@${bot.username}\nWebhook: ${url}\nMenu button: ${menu.text}`)
