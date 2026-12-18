import { useMemo, useState } from 'react'
import type { Category, NewItem, Owner } from '../types.ts'
import { CATEGORY, OWNER_KEYS, ownerLabel } from '../lib/constants.ts'
import { won } from '../lib/dates.ts'
import { parsePaste, type ParsedItem } from '../lib/parsePaste.ts'
import { useStore } from '../lib/store.tsx'
import { toast } from '../lib/toast.ts'
import { Sheet } from './Sheet.tsx'

const SAMPLE = `예시) ChatGPT 답변을 그대로 붙여넣으세요
## 컴퓨터
- 멀티탭 x2 (약 15,000원)
- 돼지코 어댑터 5개 다이소
## 식품
- 고추장 1kg 쿠팡
| 품목 | 수량 | 가격 |
|---|---|---|
| 압축팩 | 4개 | 12,000원 |`

export function PasteImport({ onClose }: { onClose: () => void }) {
  const { settings, addItems, items } = useStore()
  const [text, setText] = useState('')
  const [owner, setOwner] = useState<Owner | 'auto'>('auto')
  const [skip, setSkip] = useState<Set<number>>(new Set())
  const [edits, setEdits] = useState<Record<number, string>>({})
  const parsed = useMemo(() => parsePaste(text), [text])
  const existing = useMemo(() => new Set(items.map((i) => i.name.replace(/\s/g, ''))), [items])

  async function readClipboard() {
    try {
      setText(await navigator.clipboard.readText())
    } catch {
      toast('길게 눌러 붙여넣기 해 주세요')
    }
  }

  async function submit() {
    const rows: NewItem[] = parsed
      .map((p: ParsedItem, i) => ({ p, i }))
      .filter(({ i }) => !skip.has(i))
      .map(({ p, i }) => ({
        name: (edits[i] ?? p.name).trim(),
        category: (p.category ?? 'etc') as Category,
        owner: owner === 'auto' ? (p.owner ?? 'shared') : owner,
        price: p.price ?? null,
        qty: p.qty ?? 1,
        store: p.store ?? null,
        url: p.url ?? null,
        memo_md: p.memo ?? null,
        tags: p.tags ?? [],
      }))
      .filter((r) => r.name)
    if (!rows.length) return toast('등록할 항목이 없어요')
    await addItems(rows)
    toast(`${rows.length}개 등록했어요`)
    onClose()
  }

  const count = parsed.length - skip.size

  return (
    <Sheet title="붙여넣기 일괄 등록" onClose={onClose}>
      <div className="row" style={{ marginBottom: 8 }}>
        <button className="btn sm" onClick={readClipboard}>
          📋 클립보드에서 가져오기
        </button>
        {text && (
          <button className="btn sm ghost" onClick={() => setText('')}>
            지우기
          </button>
        )}
      </div>
      <textarea
        className="input"
        style={{ minHeight: 160 }}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setSkip(new Set())
          setEdits({})
        }}
        placeholder={SAMPLE}
      />

      {parsed.length > 0 && (
        <>
          <div className="field" style={{ marginTop: 14 }}>
            <span>누구 것으로 등록할까요?</span>
            <div className="seg">
              <button className={owner === 'auto' ? 'on' : ''} onClick={() => setOwner('auto')}>
                자동
              </button>
              {OWNER_KEYS.map((o) => (
                <button key={o} className={owner === o ? 'on' : ''} onClick={() => setOwner(o)}>
                  {ownerLabel(o, settings)}
                </button>
              ))}
            </div>
          </div>
          <p className="small muted">
            {parsed.length}줄 인식 · 체크 해제하면 제외 · 이름은 바로 고칠 수 있어요
          </p>
          {parsed.map((p, i) => {
            const off = skip.has(i)
            const dup = existing.has((edits[i] ?? p.name).replace(/\s/g, ''))
            return (
              <div key={i} className="row card" style={{ padding: 10, marginBottom: 6, opacity: off ? 0.4 : 1, background: 'var(--bg)' }}>
                <input
                  type="checkbox"
                  checked={!off}
                  style={{ width: 22, height: 22 }}
                  onChange={() =>
                    setSkip((s) => {
                      const n = new Set(s)
                      if (n.has(i)) n.delete(i)
                      else n.add(i)
                      return n
                    })
                  }
                />
                <div className="grow">
                  <input className="input" style={{ minHeight: 38, padding: '6px 10px' }} value={edits[i] ?? p.name} onChange={(e) => setEdits((x) => ({ ...x, [i]: e.target.value }))} />
                  <div className="meta tiny muted row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    <span className="badge">{CATEGORY[p.category ?? 'etc']}</span>
                    {owner === 'auto' && p.owner && <span className="badge">{ownerLabel(p.owner, settings)}</span>}
                    {p.qty && <span>×{p.qty}</span>}
                    {p.price && <span>{won(p.price)}</span>}
                    {p.store && <span>{p.store}</span>}
                    {p.memo && <span className="ellipsis" style={{ maxWidth: 180 }}>📝 {p.memo}</span>}
                    {dup && <span className="badge warn">이미 있음?</span>}
                  </div>
                </div>
              </div>
            )
          })}
          <button className="btn primary block" style={{ marginTop: 10 }} onClick={submit} disabled={count === 0}>
            {count}개 등록
          </button>
        </>
      )}
    </Sheet>
  )
}
