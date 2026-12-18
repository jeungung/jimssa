import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase.ts'
import { StoreProvider, useStore } from './lib/store.tsx'
import { go, useRoute, type Tab } from './lib/route.ts'
import { dday } from './lib/share.ts'
import { Home } from './pages/Home.tsx'
import { Items } from './pages/Items.tsx'
import { Timeline } from './pages/Timeline.tsx'
import { LuggagePage } from './pages/Luggage.tsx'
import { SettingsPage } from './pages/Settings.tsx'
import { Login } from './components/Login.tsx'
import { WhoAmI } from './components/WhoAmI.tsx'
import { Toaster } from './components/Toaster.tsx'

const TABS: { k: Tab; label: string; ico: string; title: string }[] = [
  { k: 'home', label: '홈', ico: '🏠', title: '짐싸' },
  { k: 'items', label: '목록', ico: '🛒', title: '구매 목록' },
  { k: 'timeline', label: '일정', ico: '📅', title: '일정' },
  { k: 'luggage', label: '캐리어', ico: '🧳', title: '캐리어 패킹' },
]

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (supabase && session === undefined) return <div className="app" />
  if (supabase && !session)
    return (
      <div className="app">
        <Login />
      </div>
    )
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}

function Shell() {
  const { tab, params } = useRoute()
  const { me, loading, error, settings, mode, reload } = useStore()

  if (!me)
    return (
      <div className="app">
        <WhoAmI />
      </div>
    )

  const t = TABS.find((x) => x.k === tab)
  return (
    <div className="app">
      <header className="topbar">
        <h1>{tab === 'settings' ? '설정' : t?.title}</h1>
        <span className="sub">{dday(settings)}</span>
        <button className="iconbtn" aria-label="설정" onClick={() => go(tab === 'settings' ? 'home' : 'settings')}>
          {tab === 'settings' ? '✕' : '⚙️'}
        </button>
      </header>

      {mode === 'local' && tab === 'home' && <div className="banner">📱 로컬 모드: 이 기기에만 저장돼요. 부부 공유는 README 의 Supabase 설정을 따라 해 주세요.</div>}
      {error && (
        <div className="banner" onClick={reload}>
          ⚠️ 서버 연결 오류: {error} (눌러서 다시 시도)
        </div>
      )}

      {loading ? (
        <div className="empty">불러오는 중…</div>
      ) : tab === 'items' ? (
        <Items params={params} />
      ) : tab === 'timeline' ? (
        <Timeline />
      ) : tab === 'luggage' ? (
        <LuggagePage />
      ) : tab === 'settings' ? (
        <SettingsPage />
      ) : (
        <Home />
      )}

      <div className="tabs">
        <nav>
          {TABS.map((x) => (
            <button key={x.k} className={tab === x.k ? 'on' : ''} onClick={() => go(x.k)}>
              <span className="ico">{x.ico}</span>
              {x.label}
            </button>
          ))}
        </nav>
      </div>
      <Toaster />
    </div>
  )
}
