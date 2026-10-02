import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import {
  DEFAULT_IMAGE,
  getJsonLd,
  getSeoForPath,
  getSiteUrl,
  SITE_NAME,
} from './seo.config'

const upsertMeta = (
  attribute: 'name' | 'property',
  key: string,
  content: string,
) => {
  const selector = `meta[${attribute}="${key}"]`
  let element = document.head.querySelector(selector)

  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }

  element.setAttribute('content', content)
}

const upsertLink = (rel: string, href: string) => {
  let element = document.head.querySelector(`link[rel="${rel}"]`)

  if (!element) {
    element = document.createElement('link')
    element.setAttribute('rel', rel)
    document.head.appendChild(element)
  }

  element.setAttribute('href', href)
}

const upsertJsonLd = (data: unknown) => {
  const id = 'seo-json-ld'
  let element = document.getElementById(id) as HTMLScriptElement | null

  if (!element) {
    element = document.createElement('script')
    element.id = id
    element.type = 'application/ld+json'
    document.head.appendChild(element)
  }

  element.textContent = JSON.stringify(data)
}

export const Seo = () => {
  const { pathname } = useLocation()

  useEffect(() => {
    const seo = getSeoForPath(pathname)
    const origin = getSiteUrl()
    const url = `${origin}${seo.path}`
    const image = seo.path.startsWith('http')
      ? DEFAULT_IMAGE
      : `${origin}${DEFAULT_IMAGE}`

    document.title = seo.title
    document.documentElement.lang = 'ru'

    upsertMeta('name', 'description', seo.description)
    upsertMeta('name', 'robots', seo.robots ?? 'index, follow')
    upsertMeta('name', 'theme-color', '#a97858')
    upsertMeta('property', 'og:type', 'website')
    upsertMeta('property', 'og:locale', 'ru_RU')
    upsertMeta('property', 'og:site_name', SITE_NAME)
    upsertMeta('property', 'og:title', seo.title)
    upsertMeta('property', 'og:description', seo.description)
    upsertMeta('property', 'og:url', url)
    upsertMeta('property', 'og:image', image)
    upsertMeta('name', 'twitter:card', 'summary_large_image')
    upsertMeta('name', 'twitter:title', seo.title)
    upsertMeta('name', 'twitter:description', seo.description)
    upsertMeta('name', 'twitter:image', image)

    upsertLink('canonical', url)
    upsertJsonLd(getJsonLd(origin))
  }, [pathname])

  return null
}
