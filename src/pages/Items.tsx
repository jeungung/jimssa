import { useMemo, useState } from 'react'
import type { Category, Owner, Status } from '../types.ts'
import { CATEGORY, OWNER_KEYS, ownerLabel, STATUS, STATUS_ORDER } from '../lib/constants.ts'
import { today, won } from '../lib/dates.ts'
import { byDue, cost, dueOf } from '../lib/derive.ts'
import { go } from '../lib/route.ts'
import { useStore } from '../lib/store.tsx'
import { ItemList } from '../components/ItemList.tsx'
import { ItemEditor } from '../components/ItemEditor.tsx'
import { PasteImport } from '../components/PasteImport.tsx'

type StatusFilter = Status | 'open' | 'all' | 'today'

export function Items({ params }: { params: URLSearchParams }) {
  const { items, settings } = useStore()
  const owner = (params.get('owner') ?? 'all') as Owner | 'all'
  const st = (params.get('f') ?? 'open') as StatusFilter
  const cat = (params.get('cat') ?? 'all') as Category | 'all'
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const [pasting, setPasting] = useState(false)

  const setParam = (k: string, v: string) => {
    const p = Object.fromEntries(params.entries())
    p[k] = v
    go('items', p)
  }

  const list = useMemo(() => {
    const d = today()
    const s = q.trim().toLowerCase()
    return items
      .filter((i) => owner === 'all' || i.owner === owner)
      .filter((i) => cat === 'all' || i.category === cat)
      .filter((i) => {
        if (st === 'all') return true
        if (st === 'open') return i.status === 'todo' || i.status === 'ordered'
        if (st === 'today') return i.status === 'todo' && dueOf(i, settings) <= d
        return i.status === st
      })
      .filter((i) => !s || [i.name, i.store, i.memo_md].some((x) => x?.toLowerCase().includes(s)))
      .sort(byDue(settings))
  }, [items, owner, cat, st, q, settings])

  const total = list.reduce((a, i) => a + cost(i), 0)

  const statusOpts: { k: StatusFilter; label: string }[] = [
    { k: 'open', label: '진행중' },
    { k: 'today', label: '오늘까지' },
    ...STATUS_ORDER.map((s) => ({ k: s as StatusFilter, label: STATUS[s].label })),
    { k: 'all', label: '전체' },
  ]

  return (
    <>
      <input className="input" type="search" placeholder="🔍 검색 (이름, 구매처, 메모)" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 10 }} />
      <div className="hstack" style={{ marginBottom: 8 }}>
        {statusOpts.map((o) => (
          <button key={o.k} className={`chip ${st === o.k ? 'on' : ''}`} onClick={() => setParam('f', o.k)}>
            {o.label}
          </button>
        ))}
      </div>
      <div className="hstack" style={{ marginBottom: 8 }}>
        <button className={`chip ${owner === 'all' ? 'on' : ''}`} onClick={() => setParam('owner', 'all')}>
          모두
        </button>
        {OWNER_KEYS.map((o) => (
          <button key={o} className={`chip ${owner === o ? 'on' : ''}`} onClick={() => setParam('owner', o)}>
            {ownerLabel(o, settings)}
          </button>
        ))}
        <span style={{ width: 8, flex: 'none' }} />
        <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setParam('cat', 'all')}>
          전 카테고리
        </button>
        {(Object.keys(CATEGORY) as Category[]).map((c) => (
          <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setParam('cat', c)}>
            {CATEGORY[c]}
          </button>
        ))}
      </div>
      <div className="small muted" style={{ margin: '6px 2px 10px' }}>
        {list.length}개 · {won(total)}
      </div>

      <ItemList items={list} empty={items.length ? '조건에 맞는 물품이 없어요' : '아직 물품이 없어요.\n아래 "붙여넣기"로 ChatGPT 목록을 한 번에 넣어 보세요!'} />

      <div className="fab">
        <button className="btn" onClick={() => setPasting(true)}>
          📋 붙여넣기
        </button>
        <button className="btn primary" onClick={() => setAdding(true)}>
          ＋ 추가
        </button>
      </div>
      {adding && <ItemEditor item={null} defaults={owner !== 'all' ? { owner } : undefined} onClose={() => setAdding(false)} />}
      {pasting && <PasteImport onClose={() => setPasting(false)} />}
    </>
  )
}
