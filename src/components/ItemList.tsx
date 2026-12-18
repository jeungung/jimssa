import { useState } from 'react'
import type { Item } from '../types.ts'
import { useStore } from '../lib/store.tsx'
import { ItemCard } from './ItemCard.tsx'
import { ItemEditor } from './ItemEditor.tsx'

/** 카드 목록 + 누르면 수정창. id 로 최신 상태를 다시 찾아서 실시간 변경을 반영 */
export function ItemList({ items, empty }: { items: Item[]; empty?: string }) {
  const { items: all } = useStore()
  const [openId, setOpenId] = useState<string | null>(null)
  const open = openId ? all.find((i) => i.id === openId) ?? null : null
  return (
    <>
      {items.length === 0 && empty && <div className="empty">{empty}</div>}
      {items.map((i) => (
        <ItemCard key={i.id} item={i} onOpen={(x) => setOpenId(x.id)} />
      ))}
      {open && <ItemEditor key={open.id} item={open} onClose={() => setOpenId(null)} />}
    </>
  )
}
