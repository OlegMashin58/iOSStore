import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { WebsiteCheckout, WebsiteInstall } from './Website'
import './styles.css'

const route = location.pathname.slice(import.meta.env.BASE_URL.length)
const checkout = /^checkout\/([a-f0-9-]{36}\.[\w-]{43})$/i.exec(route)
const install = /^install\/([a-f0-9]{64})$/.exec(route)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {checkout ? (
      <WebsiteCheckout token={checkout[1]} />
    ) : install ? (
      <WebsiteInstall token={install[1]} />
    ) : (
      <App />
    )}
  </StrictMode>,
)
