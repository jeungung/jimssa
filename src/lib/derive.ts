import type { Item, Luggage, Owner, Settings } from '../types.ts'
import { isOnline, VOLUME_PT } from './constants.ts'
import { today } from './dates.ts'

/** 물품에 마감일이 없으면 온라인/오프라인 기본 마감일을 사용 */
export function dueOf(i: Item, s: Settings): string {
  return i.due_date ?? (isOnline(i.store, i.url) ? s.online_deadline : s.offline_deadline)
}

export const isOpen = (i: Item) => i.status === 'todo'
export const isActive = (i: Item) => i.status !== 'skipped'
export const isDone = (i: Item) => i.status === 'bought'
export const cost = (i: Item) => (i.price ?? 0) * (i.qty || 1)

export function progress(items: Item[]) {
  const active = items.filter(isActive)
  const done = active.filter(isDone).length
  const ordered = active.filter((i) => i.status === 'ordered').length
  return { total: active.length, done, ordered, pct: active.length ? Math.round(((done + ordered * 0.5) / active.length) * 100) : 0 }
}

/** 오늘 사야 할 것(마감 오늘) / 마감 지난 것 */
export function urgent(items: Item[], s: Settings, d = today()) {
  const open = items.filter(isOpen)
  return {
    overdue: open.filter((i) => dueOf(i, s) < d).sort(byDue(s)),
    today: open.filter((i) => dueOf(i, s) === d),
    soon: open.filter((i) => dueOf(i, s) > d && dueOf(i, s) <= addDay(d)),
  }
}
function addDay(d: string) {
  const [y, m, dd] = d.split('-').map(Number)
  const x = new Date(y, m - 1, dd + 1)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export const byDue = (s: Settings) => (a: Item, b: Item) => dueOf(a, s).localeCompare(dueOf(b, s)) || a.created_at.localeCompare(b.created_at)

export function budget(items: Item[], s: Settings) {
  const out = {} as Record<Owner, { spent: number; planned: number; budget: number }>
  for (const o of ['shared', 'husband', 'wife'] as Owner[]) {
    const mine = items.filter((i) => i.owner === o && isActive(i))
    out[o] = {
      spent: mine.filter((i) => i.status !== 'todo').reduce((a, i) => a + cost(i), 0),
      planned: mine.reduce((a, i) => a + cost(i), 0),
      budget: s.budget[o] ?? 0,
    }
  }
  return out
}

export function luggageLoad(l: Luggage, items: Item[]) {
  const inside = items.filter((i) => i.luggage_id === l.id && isActive(i))
  const pt = inside.reduce((a, i) => a + (i.volume ? VOLUME_PT[i.volume] * (i.qty || 1) : 0), 0)
  const kg = inside.reduce((a, i) => a + (i.weight_kg ?? 0) * (i.qty || 1), 0)
  return {
    inside,
    pt,
    kg: Math.round(kg * 10) / 10,
    ptPct: l.capacity_pt ? Math.round((pt / l.capacity_pt) * 100) : 0,
    kgPct: l.max_kg ? Math.round((kg / Number(l.max_kg)) * 100) : 0,
    overKg: kg > Number(l.max_kg),
    overPt: pt > l.capacity_pt,
    carryOnInside: inside.filter((i) => i.tags.includes('carry_on')),
  }
}
