import { ownerLabel, OWNER_KEYS } from '../lib/constants.ts'
import { diffDays, fmt, today, won } from '../lib/dates.ts'
import { budget, progress, urgent } from '../lib/derive.ts'
import { go } from '../lib/route.ts'
import { dday } from '../lib/share.ts'
import { useStore } from '../lib/store.tsx'
import { ItemList } from '../components/ItemList.tsx'
import { LuggageGauge } from '../components/LuggageGauge.tsx'
import { ShareButton } from '../components/ShareButton.tsx'

export function Home() {
  const { items, settings, luggage } = useStore()
  const p = progress(items)
  const u = urgent(items, settings)
  const b = budget(items, settings)
  const d = today()
  const toOnline = diffDays(settings.online_deadline, d)

  return (
    <>
      <div className="card">
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <div className="grow">
            <div className="muted small">출국 {fmt(settings.departure)}</div>
            <div className="big">{dday(settings)}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="big" style={{ fontSize: 32 }}>{p.pct}%</div>
            <div className="small muted">
              완료 {p.done} · 배송중 {p.ordered} / {p.total}
            </div>
          </div>
        </div>
        <div className="bar" style={{ marginTop: 12 }}>
          <i style={{ width: p.pct + '%' }} />
        </div>
        {toOnline >= 0 && toOnline <= 3 && (
          <div className="small warn" style={{ marginTop: 10 }}>
            ⏰ 온라인 주문 마감 {fmt(settings.online_deadline)} {toOnline === 0 ? '(오늘!)' : `(${toOnline}일 남음)`}
          </div>
        )}
      </div>

      <div className="row" style={{ marginBottom: 12 }}>
        <ShareButton className="btn grow" />
        <button className="btn grow" onClick={() => go('items', { f: 'today' })}>
          🛒 오늘 살 것 보기
        </button>
      </div>

      {u.overdue.length > 0 && (
        <div className="card">
          <h2>
            <span className="over">마감 지남 {u.overdue.length}</span>
          </h2>
          <ItemList items={u.overdue} />
        </div>
      )}
      <div className="card">
        <h2>
          오늘 꼭 살 것 {u.today.length}
          <span className="right tiny dim">{fmt(d)}</span>
        </h2>
        <ItemList items={u.today} empty={items.length ? '오늘 마감인 물품이 없어요 👍' : '목록 탭에서 물품을 추가해 보세요'} />
        {u.soon.length > 0 && (
          <button className="btn sm ghost block" onClick={() => go('timeline')}>
            내일 마감 {u.soon.length}개 더 보기 →
          </button>
        )}
      </div>

      <div className="card">
        <h2>예산</h2>
        <div className="col">
          {OWNER_KEYS.map((o) => {
            const x = b[o]
            const pct = x.budget ? Math.round((x.spent / x.budget) * 100) : 0
            const planPct = x.budget ? Math.round((x.planned / x.budget) * 100) : 0
            return (
              <div key={o}>
                <div className="row small">
                  <b className="grow">{ownerLabel(o, settings)}</b>
                  <span className={pct > 100 ? 'over' : ''}>
                    {won(x.spent)} <span className="dim">/ {won(x.budget)}</span>
                  </span>
                </div>
                <div className="bar thin" style={{ position: 'relative' }}>
                  <i style={{ width: Math.min(100, planPct) + '%', background: 'var(--card-2)', position: 'absolute' }} />
                  <i style={{ width: Math.min(100, pct) + '%', background: pct > 100 ? 'var(--c-over)' : pct > 85 ? 'var(--c-warn)' : 'var(--c-done)', position: 'relative' }} />
                </div>
                <div className="tiny dim">예정 포함 {won(x.planned)}{planPct > 100 && <span className="warn"> · 예산 초과 예정</span>}</div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="card" onClick={() => go('luggage')} style={{ cursor: 'pointer' }}>
        <h2>
          캐리어 <span className="right tiny dim">자세히 →</span>
        </h2>
        <div className="grid3">
          {luggage.map((l) => (
            <LuggageGauge key={l.id} l={l} items={items} compact />
          ))}
        </div>
      </div>
    </>
  )
}
