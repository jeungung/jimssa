import { useState } from 'react'
import type { Settings as S } from '../types.ts'
import { OWNER_KEYS, ownerLabel } from '../lib/constants.ts'
import { supabase } from '../lib/supabase.ts'
import { useStore } from '../lib/store.tsx'
import { toast } from '../lib/toast.ts'
import { kakaoEnabled } from '../lib/kakao.ts'

export function SettingsPage() {
  const { settings, saveSettings, luggage, updateLuggage, me, setMe, mode, items } = useStore()
  const [s, setS] = useState<S>(settings)
  const dirty = JSON.stringify(s) !== JSON.stringify(settings)

  const save = async () => {
    await saveSettings(s)
    toast('저장했어요')
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify({ items, luggage, settings }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `jimssa-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }

  return (
    <>
      <div className="card">
        <h2>일정</h2>
        <div className="grid2">
          <label className="field">
            <span>출국일</span>
            <input className="input" type="date" value={s.departure} onChange={(e) => setS({ ...s, departure: e.target.value })} />
          </label>
          <label className="field">
            <span>시작일 (일정 탭)</span>
            <input className="input" type="date" value={s.start_date} onChange={(e) => setS({ ...s, start_date: e.target.value })} />
          </label>
          <label className="field">
            <span>온라인 주문 마감 기본값</span>
            <input className="input" type="date" value={s.online_deadline} onChange={(e) => setS({ ...s, online_deadline: e.target.value })} />
          </label>
          <label className="field">
            <span>오프라인 구매 마감 기본값</span>
            <input className="input" type="date" value={s.offline_deadline} onChange={(e) => setS({ ...s, offline_deadline: e.target.value })} />
          </label>
        </div>
      </div>

      <div className="card">
        <h2>예산 (원)</h2>
        {OWNER_KEYS.map((o) => (
          <label key={o} className="field">
            <span>{ownerLabel(o, s)}</span>
            <input
              className="input"
              inputMode="numeric"
              value={s.budget[o] || ''}
              onChange={(e) => setS({ ...s, budget: { ...s.budget, [o]: Number(e.target.value.replace(/\D/g, '')) || 0 } })}
            />
          </label>
        ))}
      </div>

      <div className="card">
        <h2>이름</h2>
        <div className="grid2">
          {(['husband', 'wife'] as const).map((o) => (
            <label key={o} className="field">
              <span>{o === 'husband' ? '남편' : '아내'} 표시 이름</span>
              <input className="input" value={s.names[o]} onChange={(e) => setS({ ...s, names: { ...s.names, [o]: e.target.value } })} />
            </label>
          ))}
        </div>
      </div>

      {dirty && (
        <button className="btn primary block" style={{ marginBottom: 12 }} onClick={save}>
          설정 저장
        </button>
      )}

      <div className="card">
        <h2>캐리어 (항공사 규정에 맞게 수정)</h2>
        <p className="tiny dim" style={{ marginTop: -4 }}>부피 포인트: S=1, M=3, L=6, XL=10. 대형 캐리어 ≈ 40pt</p>
        {luggage.map((l) => (
          <div key={l.id} className="row" style={{ marginBottom: 8 }}>
            <input className="input grow" defaultValue={l.label} onBlur={(e) => e.target.value !== l.label && updateLuggage(l.id, { label: e.target.value })} />
            <input
              className="input"
              style={{ width: 72 }}
              inputMode="numeric"
              defaultValue={l.capacity_pt}
              aria-label="부피 한도"
              onBlur={(e) => Number(e.target.value) !== l.capacity_pt && updateLuggage(l.id, { capacity_pt: Number(e.target.value) || 0 })}
            />
            <span className="tiny dim">pt</span>
            <input
              className="input"
              style={{ width: 64 }}
              inputMode="decimal"
              defaultValue={l.max_kg}
              aria-label="무게 한도"
              onBlur={(e) => Number(e.target.value) !== Number(l.max_kg) && updateLuggage(l.id, { max_kg: Number(e.target.value) || 0 })}
            />
            <span className="tiny dim">kg</span>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>이 기기</h2>
        <div className="small muted col">
          <span>
            사용자: <b>{me ? settings.names[me] : '-'}</b>{' '}
            <button className="btn sm ghost" onClick={() => setMe(null)}>
              바꾸기
            </button>
          </span>
          <span>저장 방식: {mode === 'supabase' ? '☁️ Supabase (부부 실시간 공유)' : '📱 로컬 모드 (이 기기에만 저장 — .env 에 Supabase 키를 넣으면 공유돼요)'}</span>
          <span>카카오 카드 공유: {kakaoEnabled ? '켜짐' : '꺼짐 (VITE_KAKAO_JS_KEY 없음 · 텍스트 공유는 가능)'}</span>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn sm" onClick={exportJson}>
            💾 백업 다운로드
          </button>
          {supabase && (
            <button className="btn sm ghost" onClick={() => supabase!.auth.signOut()}>
              로그아웃
            </button>
          )}
        </div>
      </div>
    </>
  )
}
