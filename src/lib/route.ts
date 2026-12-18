import { useEffect, useState } from 'react'

export type Tab = 'home' | 'items' | 'timeline' | 'luggage' | 'settings'
export interface Route {
  tab: Tab
  params: URLSearchParams
}

function parse(): Route {
  const h = location.hash.replace(/^#\/?/, '')
  const [path, qs] = h.split('?')
  const tab = (['home', 'items', 'timeline', 'luggage', 'settings'].includes(path) ? path : 'home') as Tab
  return { tab, params: new URLSearchParams(qs ?? '') }
}

export function go(tab: Tab, params?: Record<string, string>) {
  const qs = params ? new URLSearchParams(params).toString() : ''
  location.hash = `/${tab}${qs ? '?' + qs : ''}`
  window.scrollTo(0, 0)
}

export function useRoute(): Route {
  const [r, setR] = useState(parse)
  useEffect(() => {
    const h = () => setR(parse())
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])
  return r
}
