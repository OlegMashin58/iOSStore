import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import path from 'path'
import {
  DOWNLOAD_PAGE,
  SEO_PAGES,
  type ISeoPage,
} from './src/shared/seo/seo.pages.ts'

const SEO_ROUTES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/catalog', changefreq: 'daily', priority: '0.9' },
  { path: '/guide', changefreq: 'monthly', priority: '0.8' },
] as const

const buildSitemap = (baseUrl: string) => {
  const origin = baseUrl.replace(/\/$/, '')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${SEO_ROUTES.map(
  ({ path: route, changefreq, priority }) => `  <url>
    <loc>${origin}${route}</loc>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`,
).join('\n')}
</urlset>
`
}

const seoFilesPlugin = (siteUrl: string): Plugin => ({
  name: 'seo-files',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url?.split('?')[0] !== '/sitemap.xml') {
        next()
        return
      }

      const host = req.headers.host ?? 'localhost:5173'
      const protoHeader = req.headers['x-forwarded-proto']
      const proto = Array.isArray(protoHeader) ? protoHeader[0] : protoHeader
      const origin = siteUrl || `${proto || 'http'}://${host}`

      res.setHeader('Content-Type', 'application/xml; charset=utf-8')
      res.end(buildSitemap(origin))
    })
  },
})

const renderPageHtml = (html: string, page: ISeoPage, origin: string) => {
  const url = `${origin}${page.path}`
  const values: [tag: string, value: string][] = [
    ['name="description" content', page.description],
    ['name="robots" content', page.robots ?? 'index, follow'],
    ['rel="canonical" href', url],
    ['property="og:url" content', url],
    ['property="og:title" content', page.title],
    ['property="og:description" content', page.description],
    ['name="twitter:title" content', page.title],
    ['name="twitter:description" content', page.description],
  ]

  return values.reduce(
    (result, [tag, value]) => {
      const [key, attribute] = tag.split(' ')
      const pattern = new RegExp(`(${key}\\s+${attribute}=")[^"]*`)

      if (!pattern.test(result)) {
        throw new Error(`index.html has no tag with ${key}`)
      }

      return result.replace(pattern, `$1${value}`)
    },
    html.replace(/<title>[^<]*<\/title>/, `<title>${page.title}</title>`),
  )
}

// Messengers do not run JavaScript, so every page needs its own static HTML.
const pageHtmlPlugin = (siteUrl: string): Plugin => ({
  name: 'page-html',
  enforce: 'post',
  generateBundle(_, bundle) {
    const index = bundle['index.html']

    if (index?.type !== 'asset') {
      return
    }

    const origin = siteUrl.replace(/\/$/, '')

    for (const page of [...SEO_PAGES, DOWNLOAD_PAGE]) {
      if (page.path === '/') continue

      this.emitFile({
        type: 'asset',
        fileName: `${page.path.slice(1)}.html`,
        source: renderPageHtml(String(index.source), page, origin),
      })
    }
  },
})

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const siteUrl =
    env.VITE_SITE_URL || process.env.VITE_SITE_URL || 'https://1osstore.ru'

  return {
    plugins: [react(), seoFilesPlugin(siteUrl), pageHtmlPlugin(siteUrl)],
    resolve: {
      alias: {
        '@shared': path.resolve(__dirname, './src/shared'),
        '@features': path.resolve(__dirname, './src/features'),
        '@widgets': path.resolve(__dirname, './src/widgets'),
        '@assets': path.resolve(__dirname, './src/assets'),
        '@entities': path.resolve(__dirname, './src/entities'),
        '@app': path.resolve(__dirname, './src/app'),
      },
    },
  }
})
