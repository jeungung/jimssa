import { useRef, useState } from 'react'
import type { Category, Item, NewItem, Owner, Status, Tag, Volume } from '../types.ts'
import { CATEGORY, isOnline, OWNER_KEYS, ownerLabel, STATUS, STATUS_ORDER, STORES, TAGS, VOLUME_HINT, VOLUME_PT } from '../lib/constants.ts'
import { fmt } from '../lib/dates.ts'
import { compressImage } from '../lib/imageCompress.ts'
import { fetchOg } from '../lib/og.ts'
import { useStore } from '../lib/store.tsx'
import { toast } from '../lib/toast.ts'
import { Markdown } from './Markdown.tsx'
import { Sheet } from './Sheet.tsx'

type Draft = Omit<Item, 'id' | 'created_at' | 'updated_at' | 'updated_by'>

const blank = (owner: Owner): Draft => ({
  name: '',
  category: 'etc',
  owner,
  price: null,
  qty: 1,
  store: null,
  url: null,
  og_image: null,
  og_title: null,
  photos: [],
  memo_md: null,
  status: 'todo',
  due_date: null,
  volume: null,
  weight_kg: null,
  luggage_id: null,
  tags: [],
})

export function ItemEditor({ item, defaults, onClose }: { item: Item | null; defaults?: Partial<Draft>; onClose: () => void }) {
  const store = useStore()
  const { settings, luggage } = store
  const [d, setD] = useState<Draft>(() => (item ? { ...item } : { ...blank('shared'), ...defaults }))
  const [pending, setPending] = useState<Blob[]>([]) // 새 물품: 저장 전 사진
  const [busy, setBusy] = useState(false)
  const [memoEdit, setMemoEdit] = useState(!item?.memo_md)
  const [ogLoading, setOgLoading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const lastOg = useRef(item?.url ?? '')

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(/[^\d.]/g, '')))

  async function loadOg(url: string) {
    if (!/^https?:\/\//.test(url) || url === lastOg.current) return
    lastOg.current = url
    setOgLoading(true)
    try {
      const og = await fetchOg(url)
      setD((x) => ({
        ...x,
        og_title: og.title ?? x.og_title,
        og_image: og.image ?? x.og_image,
        name: x.name || (og.title ?? '').slice(0, 60),
        store: x.store ?? guessStore(url),
      }))
    } catch {
      setD((x) => ({ ...x, store: x.store ?? guessStore(url) }))
    } finally {
      setOgLoading(false)
    }
  }

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return
    setBusy(true)
    try {
      for (const f of Array.from(files)) {
        const blob = await compressImage(f)
        if (item) {
          const url = await store.uploadPhoto(item.id, blob)
          setD((x) => ({ ...x, photos: [...x.photos, url] }))
        } else {
          setPending((p) => [...p, blob])
        }
      }
    } catch (e) {
      alert((e as Error).message)
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function save() {
    if (!d.name.trim()) return toast('이름을 입력해 주세요')
    setBusy(true)
    try {
      const data = { ...d, name: d.name.trim() }
      if (item) {
        await store.updateItem(item.id, data)
      } else {
        const [created] = await store.addItems([data as NewItem])
        if (pending.length) {
          const urls: string[] = []
          for (const b of pending) urls.push(await store.uploadPhoto(created.id, b))
          await store.updateItem(created.id, { photos: urls })
        }
      }
      onClose()
    } catch (e) {
      alert((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!item || !confirm(`"${item.name}" 을(를) 삭제할까요?`)) return
    await store.deleteItem(item.id)
    onClose()
  }

  const defaultDue = isOnline(d.store, d.url) ? settings.online_deadline : settings.offline_deadline
  const previews = [...d.photos, ...pending.map((b) => URL.createObjectURL(b))]

  return (
    <Sheet
      title={item ? '물품 수정' : '물품 추가'}
      onClose={onClose}
      right={
        <button className="btn primary sm" onClick={save} disabled={busy}>
          저장
        </button>
      }
    >
      <label className="field">
        <span>이름</span>
        <input className="input" value={d.name} onChange={(e) => set('name', e.target.value)} placeholder="예: 멀티탭 (미국용)" autoFocus={!item} />
      </label>

      <div className="field">
        <span>상태</span>
        <div className="seg">
          {STATUS_ORDER.map((s: Status) => (
            <button key={s} className={d.status === s ? 'on' : ''} style={d.status === s ? { color: STATUS[s].color } : undefined} onClick={() => set('status', s)}>
              {STATUS[s].label}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span>누구 것</span>
        <div className="seg">
          {OWNER_KEYS.map((o) => (
            <button key={o} className={d.owner === o ? 'on' : ''} onClick={() => set('owner', o)}>
              {ownerLabel(o, settings)}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span>카테고리</span>
        <div className="seg">
          {(Object.keys(CATEGORY) as Category[]).map((c) => (
            <button key={c} className={d.category === c ? 'on' : ''} onClick={() => set('category', c)}>
              {CATEGORY[c]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid2">
        <label className="field">
          <span>가격 (개당, 원)</span>
          <input className="input" inputMode="numeric" value={d.price ?? ''} onChange={(e) => set('price', num(e.target.value))} placeholder="0" />
        </label>
        <label className="field">
          <span>수량</span>
          <input className="input" inputMode="numeric" value={d.qty} onChange={(e) => set('qty', Math.max(1, num(e.target.value) ?? 1))} />
        </label>
      </div>

      <label className="field">
        <span>구매처</span>
        <input className="input" list="stores" value={d.store ?? ''} onChange={(e) => set('store', e.target.value || null)} placeholder="쿠팡, 다이소, 올리브영…" />
        <datalist id="stores">
          {STORES.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </label>

      <label className="field">
        <span>링크 {ogLoading && <span className="dim">· 미리보기 불러오는 중…</span>}</span>
        <input
          className="input"
          type="url"
          inputMode="url"
          value={d.url ?? ''}
          onChange={(e) => set('url', e.target.value || null)}
          onBlur={(e) => loadOg(e.target.value.trim())}
          onPaste={(e) => {
            const t = e.clipboardData.getData('text').trim()
            setTimeout(() => loadOg(t), 0)
          }}
          placeholder="상품 링크 붙여넣기"
        />
      </label>
      {d.url && (d.og_title || d.og_image) && (
        <a className="og" href={d.url} target="_blank" rel="noreferrer" style={{ marginTop: -6, marginBottom: 14 }}>
          {d.og_image && <img src={d.og_image} alt="" referrerPolicy="no-referrer" />}
          <span className="small ellipsis">{d.og_title ?? d.url}</span>
        </a>
      )}

      <label className="field">
        <span>늦어도 언제까지 (비워두면 {fmt(defaultDue)} · {isOnline(d.store, d.url) ? '온라인 주문 마감' : '오프라인 기본'})</span>
        <input className="input" type="date" value={d.due_date ?? ''} onChange={(e) => set('due_date', e.target.value || null)} />
      </label>

      <div className="field">
        <span>사진 {busy && <span className="dim">· 압축/업로드 중…</span>}</span>
        <div className="photos">
          {previews.map((src, i) => (
            <div className="ph" key={src}>
              <a href={src} target="_blank" rel="noreferrer">
                <img src={src} alt="" />
              </a>
              <button
                className="x"
                onClick={() => (i < d.photos.length ? set('photos', d.photos.filter((_, j) => j !== i)) : setPending((p) => p.filter((_, j) => j !== i - d.photos.length)))}
              >
                ✕
              </button>
            </div>
          ))}
          <label className="addph">
            ＋
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => addPhotos(e.target.files)} />
          </label>
        </div>
      </div>

      <div className="field">
        <span className="row">
          메모 (마크다운 · ChatGPT 답변 그대로 붙여넣기 가능)
          {d.memo_md && (
            <button className="btn sm ghost" style={{ marginLeft: 'auto' }} onClick={() => setMemoEdit((v) => !v)}>
              {memoEdit ? '미리보기' : '편집'}
            </button>
          )}
        </span>
        {memoEdit ? (
          <textarea className="input" value={d.memo_md ?? ''} onChange={(e) => set('memo_md', e.target.value || null)} placeholder="사이즈, 색상, 비교 메모, 표…" />
        ) : (
          <div className="input" onClick={() => setMemoEdit(true)}>
            <Markdown text={d.memo_md ?? ''} />
          </div>
        )}
      </div>

      <div className="card" style={{ background: 'var(--bg)' }}>
        <h2>🧳 패킹</h2>
        <div className="field">
          <span>부피 {d.volume && <span className="dim">· {VOLUME_HINT[d.volume]}</span>}</span>
          <div className="seg">
            <button className={!d.volume ? 'on' : ''} onClick={() => set('volume', null)}>
              -
            </button>
            {(Object.keys(VOLUME_PT) as Volume[]).map((v) => (
              <button key={v} className={d.volume === v ? 'on' : ''} onClick={() => set('volume', v)}>
                {v}
                <span className="tiny dim"> {VOLUME_PT[v]}pt</span>
              </button>
            ))}
          </div>
        </div>
        <div className="grid2">
          <label className="field">
            <span>예상 무게 (kg, 개당)</span>
            <input className="input" inputMode="decimal" value={d.weight_kg ?? ''} onChange={(e) => set('weight_kg', num(e.target.value))} placeholder="0.5" />
          </label>
          <label className="field">
            <span>캐리어</span>
            <select className="input" value={d.luggage_id ?? ''} onChange={(e) => set('luggage_id', e.target.value || null)}>
              <option value="">미배정</option>
              {luggage.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {(Object.keys(TAGS) as Tag[]).map((t) => {
            const on = d.tags.includes(t)
            return (
              <button key={t} className={`chip ${on ? 'on' : ''}`} onClick={() => set('tags', on ? d.tags.filter((x) => x !== t) : [...d.tags, t])} title={TAGS[t].hint}>
                {t === 'carry_on' ? '🎒 ' : '🛃 '}
                {TAGS[t].label}
              </button>
            )
          })}
        </div>
        {d.tags.map((t) => (
          <div key={t} className="tiny dim" style={{ marginTop: 6 }}>
            · {TAGS[t].hint}
          </div>
        ))}
      </div>

      <div className="row" style={{ marginTop: 8 }}>
        {item && (
          <button className="btn danger" onClick={remove}>
            삭제
          </button>
        )}
        <button className="btn primary grow" onClick={save} disabled={busy}>
          저장
        </button>
      </div>
      {item?.updated_by && <p className="tiny dim">마지막 수정: {item.updated_by} · {new Date(item.updated_at).toLocaleString('ko-KR')}</p>}
    </Sheet>
  )
}

function guessStore(url: string): string | null {
  const h = (() => {
    try {
      return new URL(url).hostname
    } catch {
      return ''
    }
  })()
  if (h.includes('coupang')) return '쿠팡'
  if (h.includes('naver')) return '네이버'
  if (h.includes('daiso')) return '다이소'
  if (h.includes('oliveyoung')) return '올리브영'
  if (h.includes('11st')) return '11번가'
  if (h.includes('gmarket')) return 'G마켓'
  if (h.includes('musinsa')) return '무신사'
  if (h.includes('kurly')) return '컬리'
  if (h.includes('emart') || h.includes('ssg')) return 'SSG'
  return null
}
