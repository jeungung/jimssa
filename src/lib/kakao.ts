/* 카카오 JavaScript SDK v2 (Legacy v1 은 2026-12-31 지원 종료) */
const KEY = import.meta.env.VITE_KAKAO_JS_KEY as string | undefined
const SDK_URL = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js'

interface KakaoSDK {
  init(key: string): void
  isInitialized(): boolean
  Share: { sendDefault(opts: unknown): void }
}
declare global {
  interface Window {
    Kakao?: KakaoSDK
  }
}

export const kakaoEnabled = !!KEY

let loading: Promise<KakaoSDK> | null = null
function load(): Promise<KakaoSDK> {
  if (loading) return loading
  loading = new Promise((res, rej) => {
    if (window.Kakao) return res(window.Kakao)
    const s = document.createElement('script')
    s.src = SDK_URL
    s.crossOrigin = 'anonymous'
    s.onload = () => (window.Kakao ? res(window.Kakao) : rej(new Error('Kakao SDK 없음')))
    s.onerror = () => {
      loading = null
      rej(new Error('카카오 SDK 를 불러오지 못했어요'))
    }
    document.head.appendChild(s)
  })
  return loading
}

/** "오늘 살 것 5개, 진행률 62%" 피드 카드 공유. 누르면 앱의 해당 목록이 열림 */
export async function shareKakaoCard(opts: { title: string; description: string; path: string }) {
  if (!KEY) throw new Error('VITE_KAKAO_JS_KEY 가 설정되지 않았어요')
  const Kakao = await load()
  if (!Kakao.isInitialized()) Kakao.init(KEY)
  const url = location.origin + '/' + opts.path
  Kakao.Share.sendDefault({
    objectType: 'feed',
    content: {
      title: opts.title,
      description: opts.description,
      imageUrl: location.origin + '/icon-512.png',
      imageWidth: 512,
      imageHeight: 512,
      link: { mobileWebUrl: url, webUrl: url },
    },
    buttons: [{ title: '앱에서 보기', link: { mobileWebUrl: url, webUrl: url } }],
  })
}
