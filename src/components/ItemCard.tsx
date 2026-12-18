import type { Item } from '../types.ts'
import { CATEGORY, ownerLabel, TAGS } from '../lib/constants.ts'
import { diffDays, fmt, today, won } from '../lib/dates.ts'
import { dueOf } from '../lib/derive.ts'
import { useStore } from '../lib/store.tsx'
import { StatusChip } from './StatusChip.tsx'

export function ItemCard({ item, onOpen }: { item: Item; onOpen: (i: Item) => void }) {
  const { settings, updateItem, luggage } = useStore()
  const due = dueOf(item, settings)
  const left = diffDays(due, today())
  const lug = luggage.find((l) => l.id === item.luggage_id)
  const img = item.photos[0] ?? item.og_image
  const toggle = () => updateItem(item.id, { status: item.status === 'bought' ? 'todo' : 'bought' })

  let dueCls = 'muted'
  if (item.status === 'todo') dueCls = left < 0 ? 'over' : left <= 1 ? 'warn' : 'muted'

  return (
    <div className={`item ${item.status === 'bought' ? 'done' : ''} ${item.status === 'skipped' ? 'skipped' : ''}`} onClick={() => onOpen(item)}>
      <button
        className={`check ${item.status === 'bought' ? 'on' : ''} ${item.status === 'ordered' ? 'ordered' : ''}`}
        onClick={(e) => {
          e.stopPropagation()
          toggle()
        }}
        aria-label={item.status === 'bought' ? '구매 취소' : '구매 완료'}
      >
        {item.status === 'bought' ? '✓' : item.status === 'ordered' ? '🚚' : ''}
      </button>
      <div className="grow">
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="name grow">
            {item.name}
            {item.qty > 1 && <span className="muted"> ×{item.qty}</span>}
          </div>
          <StatusChip value={item.status} onChange={(s) => updateItem(item.id, { status: s })} />
        </div>
        <div className="meta">
          {item.price != null && <span>{won(item.price * (item.qty || 1))}</span>}
          {item.store && <span>· {item.store}</span>}
          {item.status === 'todo' && (
            <span className={dueCls}>
              · ~{fmt(due)}
              {left < 0 ? ' 지남' : left === 0 ? ' 오늘' : ''}
            </span>
          )}
        </div>
        <div className="meta">
          <span className="badge">{ownerLabel(item.owner, settings)}</span>
          <span className="badge">{CATEGORY[item.category]}</span>
          {item.tags.map((t) => (
            <span key={t} className={`badge ${t === 'carry_on' ? 'blue' : 'warn'}`}>
              {TAGS[t].label}
            </span>
          ))}
          {lug && <span className="badge">🧳 {lug.label}</span>}
          {item.memo_md && <span className="badge">📝</span>}
        </div>
      </div>
      {img && <img className="thumb" src={img} alt="" loading="lazy" referrerPolicy="no-referrer" />}
    </div>
  )
}
