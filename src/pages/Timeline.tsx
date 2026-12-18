import { addDays, fmt, range, today } from '../lib/dates.ts'
import { byDue, dueOf } from '../lib/derive.ts'
import { useStore } from '../lib/store.tsx'
import { ItemList } from '../components/ItemList.tsx'
import { STORES } from '../lib/constants.ts'

export function Timeline() {
  const { items, settings } = useStore()
  const d = today()
  const open = items.filter((i) => i.status === 'todo').sort(byDue(settings))
  const start = settings.start_date < d ? settings.start_date : d
  const days = range(start, settings.departure)
  const before = open.filter((i) => dueOf(i, settings) < start)
  const after = open.filter((i) => dueOf(i, settings) > settings.departure)
  const shipping = items.filter((i) => i.status === 'ordered')

  return (
    <>
      {shipping.length > 0 && (
        <div className="card">
          <h2>
            <span style={{ color: 'var(--c-ordered)' }}>🚚 배송 기다리는 중 {shipping.length}</span>
          </h2>
          <ItemList items={shipping} />
        </div>
      )}
      {before.length > 0 && (
        <div className="timeline-day">
          <h3 className="over">이전 마감</h3>
          <ItemList items={before} />
        </div>
      )}
      {days.map((day) => {
        const list = open.filter((i) => dueOf(i, settings) === day)
        const isPast = day < d
        const stores = groupStores(list.map((i) => i.store))
        return (
          <div key={day} className={`timeline-day ${day === d ? 'today' : ''}`} style={{ opacity: isPast && list.length === 0 ? 0.4 : 1 }}>
            <h3>
              {fmt(day)}
              {day === d && <span className="badge blue">오늘</span>}
              <span className="tiny dim" style={{ marginLeft: 'auto' }}>
                {list.length ? `${list.length}개` : ''}
              </span>
            </h3>
            {day === settings.online_deadline && <div className="milestone">⏰ 온라인 주문 마감 (택배 성탄절 휴무 고려)</div>}
            {day === addDays(settings.departure, -1) && <div className="milestone">🧳 캐리어 배정 확정 · 무게 최종 확인</div>}
            {day === settings.departure && <div className="milestone go">✈️ 출국! 여권 · 보조배터리 기내 · 충전기</div>}
            {stores && <div className="small muted" style={{ marginBottom: 8 }}>🛍 동선: {stores}</div>}
            <ItemList items={list} />
          </div>
        )
      })}
      {after.length > 0 && (
        <div className="timeline-day">
          <h3 className="warn">출국 이후로 잡힌 것 (확인 필요)</h3>
          <ItemList items={after} />
        </div>
      )}
    </>
  )
}

function groupStores(stores: (string | null)[]): string {
  const m = new Map<string, number>()
  for (const s of stores) {
    const k = s || '구매처 미정'
    m.set(k, (m.get(k) ?? 0) + 1)
  }
  const order = (k: string) => {
    const i = STORES.indexOf(k)
    return i < 0 ? 99 : i
  }
  return [...m.entries()]
    .sort((a, b) => order(a[0]) - order(b[0]))
    .map(([k, n]) => `${k} ${n}`)
    .join(' → ')
}
