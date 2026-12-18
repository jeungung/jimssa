import { useState } from 'react'
import { ownerLabel, TAGS, VOLUME_PT } from '../lib/constants.ts'
import { isActive, luggageLoad } from '../lib/derive.ts'
import { useStore } from '../lib/store.tsx'
import { LuggageGauge } from '../components/LuggageGauge.tsx'
import { ItemList } from '../components/ItemList.tsx'

export function LuggagePage() {
  const { items, luggage, settings, updateItem } = useStore()
  const [sel, setSel] = useState<string | null>(luggage[0]?.id ?? null)
  const cur = luggage.find((l) => l.id === sel) ?? null
  const active = items.filter(isActive)
  const unassigned = active.filter((i) => !i.luggage_id)
  const carryOn = active.filter((i) => i.tags.includes('carry_on'))
  const customs = active.filter((i) => i.tags.includes('customs_check'))
  const noVolume = active.filter((i) => i.luggage_id && !i.volume).length
  const totals = luggage.map((l) => luggageLoad(l, items))
  const totalKg = totals.reduce((a, t) => a + t.kg, 0)

  return (
    <>
      <div className="small muted" style={{ marginBottom: 8 }}>
        총 예상 무게 {Math.round(totalKg * 10) / 10}kg · 미배정 {unassigned.length}개
        {noVolume > 0 && <span className="warn"> · 부피 미입력 {noVolume}개</span>}
      </div>
      <div className="grid2" style={{ marginBottom: 12 }}>
        {luggage.map((l) => (
          <LuggageGauge key={l.id} l={l} items={items} selected={l.id === sel} onClick={() => setSel(l.id)} />
        ))}
      </div>

      {cur && (
        <div className="card">
          <h2>
            🧳 {cur.label} 안의 물품
            <span className="right tiny dim">{ownerLabel(cur.owner, settings)}</span>
          </h2>
          <ItemList items={luggageLoad(cur, items).inside} empty="비어 있어요. 아래에서 넣어 주세요" />
        </div>
      )}

      {cur && unassigned.length > 0 && (
        <div className="card">
          <h2>미배정 물품 → {cur.label} 에 넣기</h2>
          {unassigned.map((i) => (
            <div key={i.id} className="row" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
              <div className="grow">
                <div className="ellipsis">
                  {i.name}
                  {i.qty > 1 && <span className="muted"> ×{i.qty}</span>}
                </div>
                <div className="tiny dim">
                  {i.volume ? `${i.volume} ${VOLUME_PT[i.volume]}pt` : '부피 ?'} · {i.weight_kg ? `${i.weight_kg}kg` : '무게 ?'} · {ownerLabel(i.owner, settings)}
                  {i.tags.includes('carry_on') && <span className="over"> · 기내 필수</span>}
                </div>
              </div>
              <button className="btn sm" onClick={() => updateItem(i.id, { luggage_id: cur.id })}>
                넣기
              </button>
            </div>
          ))}
        </div>
      )}

      {carryOn.length > 0 && (
        <div className="card">
          <h2>🎒 {TAGS.carry_on.label} {carryOn.length}</h2>
          <p className="tiny dim" style={{ marginTop: -4 }}>{TAGS.carry_on.hint}</p>
          {carryOn.map((i) => {
            const lug = luggage.find((l) => l.id === i.luggage_id)
            return (
              <div key={i.id} className="small" style={{ padding: '4px 0' }}>
                {lug ? '⚠️' : '✅'} {i.name} {lug && <span className="over">→ {lug.label} 에 들어있음 (빼세요)</span>}
              </div>
            )
          })}
        </div>
      )}
      {customs.length > 0 && (
        <div className="card">
          <h2>🛃 {TAGS.customs_check.label} {customs.length}</h2>
          <p className="tiny dim" style={{ marginTop: -4 }}>{TAGS.customs_check.hint}</p>
          {customs.map((i) => (
            <div key={i.id} className="small" style={{ padding: '4px 0' }}>
              · {i.name}
            </div>
          ))}
        </div>
      )}
    </>
  )
}
