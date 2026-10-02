import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import path from 'path'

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
  generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: buildSitemap(siteUrl || 'https://example.com'),
    })
  },
})

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const siteUrl = env.VITE_SITE_URL ?? ''

  return {
    plugins: [react(), seoFilesPlugin(siteUrl)],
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
