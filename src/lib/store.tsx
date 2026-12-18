import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Item, Luggage, NewItem, Owner, Settings } from '../types.ts'
import { backend, uuid, type Snapshot } from './backend.ts'
import { DEFAULT_SETTINGS } from './constants.ts'

type Me = Exclude<Owner, 'shared'>

interface StoreValue extends Snapshot {
  loading: boolean
  error: string | null
  mode: 'supabase' | 'local'
  me: Me | null
  setMe(m: Me | null): void
  addItems(items: NewItem[]): Promise<Item[]>
  updateItem(id: string, patch: Partial<Item>): Promise<void>
  deleteItem(id: string): Promise<void>
  updateLuggage(id: string, patch: Partial<Luggage>): Promise<void>
  saveSettings(s: Settings): Promise<void>
  uploadPhoto(itemId: string, blob: Blob): Promise<string>
  reload(): Promise<void>
}

const Ctx = createContext<StoreValue | null>(null)

export function useStore(): StoreValue {
  const v = useContext(Ctx)
  if (!v) throw new Error('StoreProvider missing')
  return v
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [snap, setSnap] = useState<Snapshot>({ items: [], luggage: [], settings: DEFAULT_SETTINGS })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [me, setMeState] = useState<Me | null>(() => (localStorage.getItem('jimssa:me') as Me | null) ?? null)
  const timer = useRef<number | undefined>(undefined)

  const reload = useCallback(async () => {
    try {
      setSnap(await backend.load())
      setError(null)
    } catch (e) {
      setError(msg(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
    const unsub = backend.subscribe(() => {
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(reload, 250)
    })
    const onVisible = () => document.visibilityState === 'visible' && reload()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      unsub()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [reload])

  /** 화면 먼저 바꾸고 서버에 저장. 실패하면 알림 후 서버 상태로 되돌림 */
  const run = useCallback(
    async (optimistic: (s: Snapshot) => Snapshot, op: () => Promise<void>) => {
      setSnap(optimistic)
      try {
        await op()
      } catch (e) {
        alert('저장 실패: ' + msg(e))
        await reload()
      }
    },
    [reload],
  )

  const value = useMemo<StoreValue>(() => {
    const who = me ? snap.settings.names[me] : null
    return {
      ...snap,
      loading,
      error,
      mode: backend.mode,
      me,
      setMe(m) {
        if (m) localStorage.setItem('jimssa:me', m)
        else localStorage.removeItem('jimssa:me')
        setMeState(m)
      },
      async addItems(news) {
        const now = new Date().toISOString()
        const items: Item[] = news.map((n) => ({
          category: 'etc',
          owner: 'shared',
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
          ...n,
          id: uuid(),
          updated_by: who,
          created_at: now,
          updated_at: now,
        }))
        await run((s) => ({ ...s, items: [...s.items, ...items] }), () => backend.insertItems(items))
        return items
      },
      async updateItem(id, patch) {
        const p = { ...patch, updated_by: who }
        await run(
          (s) => ({ ...s, items: s.items.map((i) => (i.id === id ? { ...i, ...p, updated_at: new Date().toISOString() } : i)) }),
          () => backend.updateItem(id, p),
        )
      },
      async deleteItem(id) {
        await run((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) }), () => backend.deleteItem(id))
      },
      async updateLuggage(id, patch) {
        await run(
          (s) => ({ ...s, luggage: s.luggage.map((l) => (l.id === id ? { ...l, ...patch } : l)) }),
          () => backend.updateLuggage(id, patch),
        )
      },
      async saveSettings(settings) {
        await run((s) => ({ ...s, settings }), () => backend.saveSettings(settings))
      },
      uploadPhoto: (itemId, blob) => backend.uploadPhoto(itemId, blob),
      reload,
    }
  }, [snap, loading, error, me, run, reload])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

function msg(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return String(e)
}
