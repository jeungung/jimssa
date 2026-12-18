// Vercel 서버리스 함수: GET /api/og?url=https://...  →  { title, image }
// 브라우저에서는 CORS 때문에 다른 사이트 HTML 을 못 읽어서 서버에서 대신 읽어 옴.

const PRIVATE_HOST = /^(localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|\[?::1\]?|\[?f[cd])/i

function pick(html, names) {
  for (const n of names) {
    const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*content=["']([^"']+)["']`, 'i')
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${n}["']`, 'i')
    const m = html.match(re1) || html.match(re2)
    if (m) return m[1]
  }
  return undefined
}

function decode(s) {
  if (!s) return s
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim()
}

export default async function handler(req, res) {
  let target
  try {
    target = new URL(String(req.query.url || ''))
  } catch {
    return res.status(400).json({ error: 'bad url' })
  }
  if (!/^https?:$/.test(target.protocol) || PRIVATE_HOST.test(target.hostname)) {
    return res.status(400).json({ error: 'blocked url' })
  }
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 6000)
    const r = await fetch(target, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; JimssaLinkPreview/1.0; facebookexternalhit/1.1)',
        'accept-language': 'ko-KR,ko;q=0.9',
        accept: 'text/html',
      },
    })
    clearTimeout(t)
    const html = (await r.text()).slice(0, 600_000)
    const title = decode(pick(html, ['og:title', 'twitter:title']) || (html.match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1])
    let image = decode(pick(html, ['og:image', 'og:image:url', 'twitter:image']))
    if (image) image = new URL(image, r.url || target).toString()
    res.setHeader('cache-control', 's-maxage=86400, stale-while-revalidate')
    return res.status(200).json({ title, image })
  } catch (e) {
    return res.status(200).json({ error: String(e && e.message ? e.message : e) })
  }
}
