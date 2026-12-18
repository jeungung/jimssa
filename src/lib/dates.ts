const WD = ['일', '월', '화', '수', '목', '금', '토']

/** 기기 현지 기준 오늘 YYYY-MM-DD */
export function today(): string {
  const d = new Date()
  return ymd(d)
}
export function ymd(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
function parse(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export function diffDays(a: string, b: string): number {
  return Math.round((parse(a).getTime() - parse(b).getTime()) / 86400000)
}
export function addDays(s: string, n: number): string {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return ymd(d)
}
/** 12/23(수) */
export function fmt(s: string | null | undefined): string {
  if (!s) return ''
  const d = parse(s)
  return `${d.getMonth() + 1}/${d.getDate()}(${WD[d.getDay()]})`
}
export function range(from: string, to: string): string[] {
  const out: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}
export function won(n: number | null | undefined): string {
  if (n == null) return ''
  return n.toLocaleString('ko-KR') + '원'
}
