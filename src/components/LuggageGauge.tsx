import type { Item, Luggage } from '../types.ts'
import { luggageLoad } from '../lib/derive.ts'

function color(pct: number) {
  return pct > 100 ? 'var(--c-over)' : pct >= 85 ? 'var(--c-warn)' : 'var(--c-done)'
}

export function LuggageGauge({ l, items, compact, selected, onClick }: { l: Luggage; items: Item[]; compact?: boolean; selected?: boolean; onClick?: () => void }) {
  const s = luggageLoad(l, items)
  return (
    <div className={`lug ${selected ? 'sel' : ''}`} onClick={onClick}>
      <div className="row">
        <span className="label grow ellipsis">{l.label}</span>
        {!compact && <span className="tiny dim">{s.inside.length}개</span>}
      </div>
      <div className="tiny muted" style={{ marginTop: 6 }}>
        부피 {s.pt}/{l.capacity_pt}pt
      </div>
      <div className="bar thin">
        <i style={{ width: Math.min(100, s.ptPct) + '%', background: color(s.ptPct) }} />
      </div>
      <div className={`tiny ${s.overKg ? 'over' : 'muted'}`} style={{ marginTop: 6 }}>
        무게 {s.kg}/{l.max_kg}kg {s.overKg && '⚠ 초과'}
      </div>
      <div className="bar thin">
        <i style={{ width: Math.min(100, s.kgPct) + '%', background: color(s.kgPct) }} />
      </div>
      {s.carryOnInside.length > 0 && <div className="tiny over" style={{ marginTop: 6 }}>⚠ 기내 필수 {s.carryOnInside.length}개 들어있음</div>}
    </div>
  )
}
