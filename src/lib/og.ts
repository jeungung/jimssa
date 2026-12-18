export interface OgResult {
  title?: string
  image?: string
}
/** Vercel 서버리스 함수(api/og.js)로 링크의 제목·썸네일을 가져옴. 로컬 개발(vite)에선 동작 안 함 */
export async function fetchOg(url: string): Promise<OgResult> {
  const r = await fetch('/api/og?url=' + encodeURIComponent(url))
  if (!r.ok) throw new Error('미리보기 실패 ' + r.status)
  const ct = r.headers.get('content-type') ?? ''
  if (!ct.includes('json')) throw new Error('미리보기 서버 없음')
  return (await r.json()) as OgResult
}
