export type Status = 'todo' | 'ordered' | 'bought' | 'skipped'
export type Owner = 'shared' | 'husband' | 'wife'
export type Category = 'home' | 'computer' | 'personal' | 'food' | 'etc'
export type Volume = 'S' | 'M' | 'L' | 'XL'
export type Tag = 'carry_on' | 'customs_check'

export interface Item {
  id: string
  name: string
  category: Category
  owner: Owner
  price: number | null
  qty: number
  store: string | null
  url: string | null
  og_image: string | null
  og_title: string | null
  photos: string[]
  memo_md: string | null
  status: Status
  due_date: string | null // YYYY-MM-DD
  volume: Volume | null
  weight_kg: number | null
  luggage_id: string | null
  tags: Tag[]
  updated_by: string | null
  created_at: string
  updated_at: string
}

export interface Luggage {
  id: string
  label: string
  owner: Owner
  type: 'large' | 'business'
  capacity_pt: number
  max_kg: number
  sort: number
}

export interface Settings {
  departure: string
  online_deadline: string
  offline_deadline: string
  start_date: string
  budget: Record<Owner, number>
  names: { husband: string; wife: string }
}

export type NewItem = Partial<Omit<Item, 'id' | 'created_at' | 'updated_at'>> & { name: string }
