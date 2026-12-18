import type { Category, Owner, Tag } from '../types.ts'

export interface ParsedItem {
  name: string
  price?: number
  qty?: number
  category?: Category
  owner?: Owner
  store?: string
  url?: string
  memo?: string
  tags?: Tag[]
}

const CAT_HEADING: [RegExp, Category][] = [
  [/컴퓨터|전자|IT|디지털|가전/i, 'computer'],
  [/식품|음식|먹거리|식료품|식재료|간식|양념/, 'food'],
  [/개인|의류|옷|화장|위생|세면|약|뷰티/, 'personal'],
  [/가정|주방|생활|살림|욕실|청소|침구/, 'home'],
  [/기타/, 'etc'],
]
const CAT_KEYWORD: [RegExp, Category][] = [
  [/노트북|충전기|케이블|어댑터|멀티탭|마우스|키보드|모니터|SSD|USB|허브|보조\s?배터리|변압기|돼지코|플러그|이어폰|헤드폰|태블릿|아이패드|공유기|외장|HDMI|웹캠|프린터/i, 'computer'],
  [/라면|김치|고추장|된장|간장|참기름|들기름|고춧가루|과자|커피|믹스|햇반|쌀|소스|양념|멸치|미역|다시마|김(?!\S)|떡|젓갈|육포|스팸|참치|누룽지|녹차|보리차|조미/, 'food'],
  [/수건|이불|베개|냄비|프라이팬|그릇|수저|젓가락|칼|도마|행주|청소|세제|옷걸이|밀폐|용기|국자|뒤집개|밥솥|전기포트|압축팩|지퍼백|고무장갑|수세미|욕실|빨래/, 'home'],
  [/화장품|샴푸|린스|칫솔|치약|속옷|양말|옷|약|렌즈|안경|로션|선크림|마스크|면도|패딩|신발|슬리퍼|파스|영양제|비타민|팩|크림|빗|머리끈/, 'personal'],
]
const STORE_RE = /(쿠팡|다이소|올리브영|이마트|코스트코|네이버|11번가|G마켓|무신사|홈플러스|롯데마트|컬리|오늘의집|하이마트|약국)/
const CARRY_ON_RE = /보조\s?배터리|배터리|노트북|라이터|전자담배|맥북|카메라/
const CUSTOMS_RE = /육포|소시지|햄(?!버)|스팸|고기|육류|사골|곰탕|라면|계란|과일|씨앗|종자|흙|만두|소고기|돼지고기|삼겹|닭가슴살|닭/

const BULLET_RE = /^\s*(?:[-*+•·▪◦●○]|\d+[.)]|[①-⑳]|\[[ xX]\]|☐|☑|✅|✔️?|□|■|▶|→)\s*/
const PRICE_MAN_RE = /(?:약\s*)?(\d+(?:\.\d+)?)\s*만\s*원/
const PRICE_RE = /(?:약\s*)?(?:₩\s?(\d{1,3}(?:,\d{3})+|\d+)|(\d{1,3}(?:,\d{3})+|\d{3,})\s*원)/
const QTY_RE = /(?:[x×*]\s?(\d{1,3})(?![\d,])|(\d{1,3})\s?(?:개|EA|ea|팩|박스|병|장|켤레|세트|봉|통|매|권)(?![가-힣]))/
const URL_RE = /https?:\/\/[^\s)>\]]+/

function cleanInline(s: string) {
  return s
    .replace(/\*\*|__|`/g, '')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1 $2')
    .trim()
}

function headingOf(line: string): string | null {
  const t = line.trim()
  let m = t.match(/^#{1,6}\s+(.+)$/)
  if (m) return m[1]
  m = t.match(/^\*\*([^*]+)\*\*:?$/)
  if (m) return m[1]
  m = t.match(/^\[([^\]]+)\]$/)
  if (m) return m[1]
  m = t.match(/^([^:：\d]{1,20})[:：]$/)
  if (m) return m[1]
  return null
}

function ownerOf(s: string): Owner | undefined {
  if (/공동|공용|같이|함께/.test(s)) return 'shared'
  if (/남편|신랑|남자/.test(s)) return 'husband'
  if (/아내|와이프|부인|신부|여자/.test(s)) return 'wife'
  return undefined
}

function guessCategory(s: string): Category | undefined {
  for (const [re, c] of CAT_KEYWORD) if (re.test(s)) return c
  return undefined
}

/** 한 줄(또는 표의 한 행)을 물품으로 해석 */
export function parseLine(raw: string): ParsedItem | null {
  let s = cleanInline(raw)
  while (BULLET_RE.test(s)) s = s.replace(BULLET_RE, '')
  if (!s) return null

  const out: ParsedItem = { name: '' }
  const url = s.match(URL_RE)
  if (url) {
    out.url = url[0]
    s = s.replace(url[0], ' ')
  }
  const man = s.match(PRICE_MAN_RE)
  const pr = man ? null : s.match(PRICE_RE)
  if (man) {
    out.price = Math.round(parseFloat(man[1]) * 10000)
    s = s.replace(man[0], ' ')
  } else if (pr) {
    out.price = parseInt((pr[1] ?? pr[2]).replace(/,/g, ''), 10)
    s = s.replace(pr[0], ' ')
  }
  const q = s.match(QTY_RE)
  if (q) {
    out.qty = parseInt(q[1] ?? q[2], 10)
    s = s.replace(q[0], ' ')
  }
  const st = s.match(STORE_RE)
  if (st) {
    out.store = st[1]
    const without = s.replace(new RegExp(`\\s*(?:@|에서)?\\s*${st[1]}(?:에서)?\\s*`), ' ').trim()
    if (without) s = without
  }

  s = s.replace(/[(（\[]\s*[,·/]?\s*[)）\]]/g, ' ').trim()

  // "이름 - 설명", "이름: 설명", "이름 (설명)" → 이름과 메모로 분리
  const sep = s.match(/^(.+?)\s+[-–—:：]\s+(.+)$/) ?? s.match(/^([^:：]{1,40})[:：]\s*(.+)$/)
  let name = s
  let memo: string | undefined
  if (sep) {
    name = sep[1]
    memo = sep[2]
  }
  const paren = name.match(/^(.+?)\s*[(（]([^)）]*)[)）]\s*$/)
  if (paren) {
    name = paren[1]
    memo = [paren[2], memo].filter(Boolean).join(' · ')
  }
  name = name.replace(/\s{2,}/g, ' ').replace(/[,·/|\s]+$/, '').replace(/^[,·/|\s]+/, '').trim()
  if (!name || name.length > 60 || /^[\d\s.,]+$/.test(name)) return null
  out.name = name
  if (memo) out.memo = memo.replace(/\s{2,}/g, ' ').trim()

  const all = raw
  out.category = guessCategory(name) ?? guessCategory(all)
  out.owner = ownerOf(all)
  const tags: Tag[] = []
  if (CARRY_ON_RE.test(all)) tags.push('carry_on')
  if (CUSTOMS_RE.test(name)) tags.push('customs_check')
  if (tags.length) out.tags = tags
  return out
}

const HEADER_CELL = /^(품목|항목|이름|물품|상품|제품|item|name|구분|카테고리|가격|수량|비고|메모|구매처|우선순위|필요|체크)$/i

/** ChatGPT/Claude 가 만든 목록(불릿, 번호, 체크박스, 마크다운 표)을 물품 목록으로 변환 */
export function parsePaste(text: string): ParsedItem[] {
  const out: ParsedItem[] = []
  let cat: Category | undefined
  let owner: Owner | undefined

  for (const line of text.split(/\r?\n/)) {
    const t = line.trim()
    if (!t || /^[-=_*]{3,}$/.test(t)) continue

    const h = headingOf(t)
    if (h) {
      const c = CAT_HEADING.find(([re]) => re.test(h))
      cat = c ? c[1] : undefined
      owner = ownerOf(h)
      continue
    }

    if (t.startsWith('|')) {
      const cells = t.split('|').slice(1, -1).map((c) => cleanInline(c))
      if (cells.every((c) => /^:?-{2,}:?$/.test(c) || c === '')) continue
      if (cells.some((c) => HEADER_CELL.test(c))) continue
      const nameIdx = cells.findIndex((c) => c && !/^[\d,.\s원₩xX×개]+$/.test(c) && c.length <= 60)
      if (nameIdx < 0) continue
      const rest = cells.filter((_, i) => i !== nameIdx && cells[i])
      const p = parseLine(cells[nameIdx] + ' ' + rest.join(' '))
      if (!p) continue
      p.name = parseLine(cells[nameIdx])?.name ?? p.name
      const memoCells = rest.filter((c) => !PRICE_RE.test(c) && !PRICE_MAN_RE.test(c) && !/^\d+\s*(개|EA)?$/.test(c) && !STORE_RE.test(c))
      p.memo = memoCells.join(' · ') || undefined
      out.push({ ...p, category: cat ?? p.category, owner: owner ?? p.owner })
      continue
    }

    // 설명 문장(마침표로 끝나는 긴 줄)은 건너뜀
    if (!BULLET_RE.test(t) && ((t.length > 25 && /[.!?다요]$/.test(t)) || /입니다|하세요|드릴게요|드립니다|추천해요|좋아요/.test(t))) continue

    const p = parseLine(t)
    if (p) out.push({ ...p, category: cat ?? p.category, owner: owner ?? p.owner })
  }
  return out
}
