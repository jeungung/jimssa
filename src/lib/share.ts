import type { Item, Settings } from '../types.ts'
import { ownerLabel, STATUS } from './constants.ts'
import { diffDays, fmt, today, won } from './dates.ts'
import { byDue, dueOf, isActive, progress } from './derive.ts'

export type ShareScope = 'today' | 'todo' | 'all'

export function dday(s: Settings) {
  const n = diffDays(s.departure, today())
  return n > 0 ? `D-${n}` : n === 0 ? 'D-DAY' : `D+${-n}`
}

/** 카톡에 붙여넣기 좋은 ☐/☑ 체크리스트 텍스트 */
export function buildShareText(items: Item[], s: Settings, scope: ShareScope): string {
  const p = progress(items)
  const d = today()
  let list = items.filter(isActive).sort(byDue(s))
  let title = '전체 목록'
  if (scope === 'today') {
    list = list.filter((i) => i.status === 'todo' && dueOf(i, s) <= d)
    title = `오늘까지 살 것 (${fmt(d)})`
  } else if (scope === 'todo') {
    list = list.filter((i) => i.status === 'todo')
    title = '아직 안 산 것'
  }
  const lines = [`🧳 짐싸 ${dday(s)} · 진행률 ${p.pct}% (${p.done}/${p.total})`, `[${title}] ${list.length}개`, '']
  for (const i of list) {
    const box = i.status === 'bought' ? '☑' : i.status === 'ordered' ? '🚚' : '☐'
    const meta = [
      i.qty > 1 ? `x${i.qty}` : '',
      i.store ?? '',
      i.owner !== 'shared' ? ownerLabel(i.owner, s) : '',
      i.status === 'todo' && scope !== 'today' ? `~${fmt(dueOf(i, s))}` : '',
      i.price ? won(i.price * (i.qty || 1)) : '',
    ].filter(Boolean)
    lines.push(`${box} ${i.name}${meta.length ? ` (${meta.join(', ')})` : ''}`)
  }
  if (list.length === 0) lines.push('🎉 없음!')
  lines.push('', `${STATUS.bought.label} ${p.done} · ${STATUS.ordered.label} ${p.ordered}`, location.origin)
  return lines.join('\n')
}

/** 휴대폰 기본 공유창 → 없으면 클립보드 복사. 반환값: 'shared' | 'copied' */
export async function shareText(text: string): Promise<'shared' | 'copied' | 'cancelled'> {
  if (navigator.share) {
    try {
      await navigator.share({ text })
      return 'shared'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled'
    }
  }
  await copyText(text)
  return 'copied'
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
}
