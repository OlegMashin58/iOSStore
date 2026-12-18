import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'telegram-sdk',
      apply: 'build',
      transformIndexHtml: () => [
        {
          tag: 'script',
          attrs: { src: 'https://telegram.org/js/telegram-web-app.js' },
          injectTo: 'head-prepend',
        },
      ],
    },
  ],
})
