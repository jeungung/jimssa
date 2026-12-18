import type { Item, Luggage, Settings } from '../types.ts'
import { DEFAULT_LUGGAGE, DEFAULT_SETTINGS } from './constants.ts'
import { supabase } from './supabase.ts'

export interface Snapshot {
  items: Item[]
  luggage: Luggage[]
  settings: Settings
}

export interface Backend {
  mode: 'supabase' | 'local'
  load(): Promise<Snapshot>
  insertItems(items: Item[]): Promise<void>
  updateItem(id: string, patch: Partial<Item>): Promise<void>
  deleteItem(id: string): Promise<void>
  updateLuggage(id: string, patch: Partial<Luggage>): Promise<void>
  saveSettings(s: Settings): Promise<void>
  uploadPhoto(itemId: string, blob: Blob): Promise<string>
  subscribe(onChange: () => void): () => void
}

export function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

function mergeSettings(data: Partial<Settings> | null | undefined): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...(data ?? {}),
    budget: { ...DEFAULT_SETTINGS.budget, ...(data?.budget ?? {}) },
    names: { ...DEFAULT_SETTINGS.names, ...(data?.names ?? {}) },
  }
}

/* ---------------- Supabase ---------------- */

function supabaseBackend(): Backend {
  const sb = supabase!
  const check = <T,>(r: { error: unknown; data?: unknown }) => {
    if (r.error) throw r.error
    return r.data as T
  }
  return {
    mode: 'supabase',
    async load() {
      const [it, lg, st] = await Promise.all([
        sb.from('items').select('*').order('created_at'),
        sb.from('luggage').select('*').order('sort'),
        sb.from('settings').select('*').eq('id', 1).maybeSingle(),
      ])
      let luggage = check<Luggage[]>(lg) ?? []
      if (luggage.length === 0) {
        luggage = check<Luggage[]>(await sb.from('luggage').insert(DEFAULT_LUGGAGE).select('*'))
      }
      const row = check<{ data: Settings } | null>(st)
      if (!row) await sb.from('settings').upsert({ id: 1, data: DEFAULT_SETTINGS })
      return { items: check<Item[]>(it) ?? [], luggage, settings: mergeSettings(row?.data) }
    },
    async insertItems(items) {
      const rows = items.map(({ created_at: _c, updated_at: _u, ...rest }) => rest)
      check(await sb.from('items').insert(rows))
    },
    async updateItem(id, patch) {
      const { created_at: _c, updated_at: _u, id: _i, ...rest } = patch
      check(await sb.from('items').update(rest).eq('id', id))
    },
    async deleteItem(id) {
      check(await sb.from('items').delete().eq('id', id))
    },
    async updateLuggage(id, patch) {
      const { id: _i, ...rest } = patch
      check(await sb.from('luggage').update(rest).eq('id', id))
    },
    async saveSettings(s) {
      check(await sb.from('settings').upsert({ id: 1, data: s, updated_at: new Date().toISOString() }))
    },
    async uploadPhoto(itemId, blob) {
      const path = `${itemId}/${Date.now()}.jpg`
      check(await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false }))
      return sb.storage.from('photos').getPublicUrl(path).data.publicUrl
    },
    subscribe(onChange) {
      const ch = sb
        .channel('jimssa')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'items' }, onChange)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'luggage' }, onChange)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, onChange)
        .subscribe()
      return () => {
        sb.removeChannel(ch)
      }
    },
  }
}

/* ---------------- Local (이 기기에만 저장) ---------------- */

const KEY = 'jimssa:v1'

function localBackend(): Backend {
  const read = (): Snapshot => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) {
        const s = JSON.parse(raw) as Snapshot
        return { ...s, settings: mergeSettings(s.settings) }
      }
    } catch {
      /* ignore */
    }
    return {
      items: [],
      luggage: DEFAULT_LUGGAGE.map((l) => ({ ...l, id: uuid() })),
      settings: DEFAULT_SETTINGS,
    }
  }
  const write = (s: Snapshot) => localStorage.setItem(KEY, JSON.stringify(s))
  const mutate = (fn: (s: Snapshot) => void) => {
    const s = read()
    fn(s)
    write(s)
  }
  return {
    mode: 'local',
    async load() {
      const s = read()
      write(s)
      return s
    },
    async insertItems(items) {
      mutate((s) => s.items.push(...items))
    },
    async updateItem(id, patch) {
      mutate((s) => {
        s.items = s.items.map((i) => (i.id === id ? { ...i, ...patch, updated_at: new Date().toISOString() } : i))
      })
    },
    async deleteItem(id) {
      mutate((s) => {
        s.items = s.items.filter((i) => i.id !== id)
      })
    },
    async updateLuggage(id, patch) {
      mutate((s) => {
        s.luggage = s.luggage.map((l) => (l.id === id ? { ...l, ...patch } : l))
      })
    },
    async saveSettings(settings) {
      mutate((s) => {
        s.settings = settings
      })
    },
    async uploadPhoto(_itemId, blob) {
      return await new Promise<string>((res, rej) => {
        const fr = new FileReader()
        fr.onload = () => res(fr.result as string)
        fr.onerror = rej
        fr.readAsDataURL(blob)
      })
    },
    subscribe(onChange) {
      const h = (e: StorageEvent) => e.key === KEY && onChange()
      window.addEventListener('storage', h)
      return () => window.removeEventListener('storage', h)
    },
  }
}

export const backend: Backend = supabase ? supabaseBackend() : localBackend()
