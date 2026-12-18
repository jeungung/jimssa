import type { Category, Luggage, Owner, Settings, Status, Tag, Volume } from '../types.ts'

export const STATUS: Record<Status, { label: string; color: string }> = {
  todo: { label: '사야 함', color: 'var(--c-todo)' },
  ordered: { label: '주문·배송중', color: 'var(--c-ordered)' },
  bought: { label: '구매 완료', color: 'var(--c-done)' },
  skipped: { label: '보류·포기', color: 'var(--c-skip)' },
}
export const STATUS_ORDER: Status[] = ['todo', 'ordered', 'bought', 'skipped']

export const CATEGORY: Record<Category, string> = {
  home: '가정',
  computer: '컴퓨터',
  personal: '개인',
  food: '식품',
  etc: '기타',
}

export const OWNER_KEYS: Owner[] = ['shared', 'husband', 'wife']
export function ownerLabel(o: Owner, s: Settings) {
  return o === 'shared' ? '공동' : s.names[o]
}

export const VOLUME_PT: Record<Volume, number> = { S: 1, M: 3, L: 6, XL: 10 }
export const VOLUME_HINT: Record<Volume, string> = {
  S: '손바닥 (충전기, 화장품)',
  M: '신발상자 (옷 몇 벌, 소형가전)',
  L: '캐리어 1/6 (이불 압축팩, 냄비)',
  XL: '캐리어 1/4 이상 (모니터, 대형 가전)',
}

export const TAGS: Record<Tag, { label: string; hint: string }> = {
  carry_on: { label: '기내 필수', hint: '보조배터리·리튬배터리 제품은 위탁 수하물 불가' },
  customs_check: { label: '미국 반입 확인', hint: '육류 성분 식품(라면 스프 포함), 생과일, 씨앗 등은 신고/반입 제한' },
}

export const STORES = ['쿠팡', '네이버', '다이소', '올리브영', '이마트', '코스트코', '11번가', 'G마켓', '무신사', '오프라인']
export const ONLINE_STORES = ['쿠팡', '네이버', '11번가', 'G마켓', '무신사', '알리', 'SSG', '온라인', '마켓컬리', '컬리', '오늘의집']
export function isOnline(store: string | null | undefined, url?: string | null) {
  if (store && ONLINE_STORES.some((s) => store.includes(s))) return true
  return !store && !!url
}

export const DEFAULT_SETTINGS: Settings = {
  departure: '2026-12-26',
  online_deadline: '2026-12-23',
  offline_deadline: '2026-12-25',
  start_date: '2026-12-19',
  budget: { shared: 1500000, husband: 500000, wife: 500000 },
  names: { husband: '남편', wife: '아내' },
}

export const DEFAULT_LUGGAGE: Omit<Luggage, 'id'>[] = [
  { label: '남편 대형1', owner: 'husband', type: 'large', capacity_pt: 40, max_kg: 23, sort: 1 },
  { label: '남편 대형2', owner: 'husband', type: 'large', capacity_pt: 40, max_kg: 23, sort: 2 },
  { label: '남편 비즈니스', owner: 'husband', type: 'business', capacity_pt: 20, max_kg: 23, sort: 3 },
  { label: '아내 대형1', owner: 'wife', type: 'large', capacity_pt: 40, max_kg: 23, sort: 4 },
  { label: '아내 대형2', owner: 'wife', type: 'large', capacity_pt: 40, max_kg: 23, sort: 5 },
  { label: '아내 비즈니스', owner: 'wife', type: 'business', capacity_pt: 20, max_kg: 23, sort: 6 },
]
