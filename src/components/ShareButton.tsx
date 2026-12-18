import { useState } from 'react'
import { buildShareText, dday, shareText, type ShareScope } from '../lib/share.ts'
import { kakaoEnabled, shareKakaoCard } from '../lib/kakao.ts'
import { progress, urgent } from '../lib/derive.ts'
import { useStore } from '../lib/store.tsx'
import { toast } from '../lib/toast.ts'
import { Sheet } from './Sheet.tsx'

const SCOPES: { k: ShareScope; label: string }[] = [
  { k: 'today', label: '오늘까지 살 것' },
  { k: 'todo', label: '안 산 것 전체' },
  { k: 'all', label: '전체 목록' },
]

export function ShareButton({ className = 'btn', label = '💬 카톡 공유' }: { className?: string; label?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      {open && <ShareSheet onClose={() => setOpen(false)} />}
    </>
  )
}

function ShareSheet({ onClose }: { onClose: () => void }) {
  const { items, settings } = useStore()
  const [scope, setScope] = useState<ShareScope>('today')
  const text = buildShareText(items, settings, scope)

  async function doShare() {
    const r = await shareText(text)
    if (r === 'copied') toast('복사했어요. 카톡에 붙여넣기 하세요')
  }
  async function doKakao() {
    const p = progress(items)
    const u = urgent(items, settings)
    const n = u.today.length + u.overdue.length
    try {
      await shareKakaoCard({
        title: `🧳 짐싸 ${dday(settings)} · 진행률 ${p.pct}%`,
        description: n ? `오늘까지 살 것 ${n}개 · 완료 ${p.done}/${p.total}` : `오늘 살 것 없음 · 완료 ${p.done}/${p.total}`,
        path: '#/items?f=today',
      })
    } catch (e) {
      alert((e as Error).message)
    }
  }

  return (
    <Sheet title="카카오톡 공유" onClose={onClose}>
      <div className="seg" style={{ marginBottom: 12 }}>
        {SCOPES.map((s) => (
          <button key={s.k} className={scope === s.k ? 'on' : ''} onClick={() => setScope(s.k)}>
            {s.label}
          </button>
        ))}
      </div>
      <pre className="input" style={{ whiteSpace: 'pre-wrap', fontSize: 14, maxHeight: '40dvh', overflow: 'auto', margin: 0 }}>
        {text}
      </pre>
      <div className="col" style={{ marginTop: 12 }}>
        <button className="btn primary block" onClick={doShare}>
          📤 텍스트로 공유 / 복사
        </button>
        {kakaoEnabled && (
          <button className="btn block" style={{ background: '#FEE500', color: '#191919' }} onClick={doKakao}>
            카카오톡 카드로 보내기
          </button>
        )}
      </div>
    </Sheet>
  )
}
