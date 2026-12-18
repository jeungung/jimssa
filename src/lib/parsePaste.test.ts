import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parsePaste } from './parsePaste.ts'

test('bullets, headings, price, qty', () => {
  const r = parsePaste(`## 컴퓨터/전자
- **멀티탭** - 미국 전압용 x2 (약 15,000원)
- 돼지코 어댑터 5개 다이소
1. 보조배터리 20000mAh: 기내 반입

### 식품
☐ 신라면 1박스 2만원
`)
  assert.equal(r.length, 4)
  assert.equal(r[0].name, '멀티탭')
  assert.equal(r[0].qty, 2)
  assert.equal(r[0].price, 15000)
  assert.equal(r[0].category, 'computer')
  assert.equal(r[0].memo, '미국 전압용')
  assert.equal(r[1].name, '돼지코 어댑터')
  assert.equal(r[1].qty, 5)
  assert.equal(r[1].store, '다이소')
  assert.equal(r[1].tags, undefined)
  assert.equal(r[2].name, '보조배터리 20000mAh')
  assert.deepEqual(r[2].tags, ['carry_on'])
  assert.equal(r[3].name, '신라면')
  assert.equal(r[3].price, 20000)
  assert.equal(r[3].category, 'food')
  assert.ok(r[3].tags?.includes('customs_check'))
})

test('markdown table', () => {
  const r = parsePaste(`| 품목 | 수량 | 예상 가격 | 비고 |
|---|---|---|---|
| 압축팩 | 4개 | 12,000원 | 이불용 |
| 고무장갑 | 2 | ₩3000 | |`)
  assert.equal(r.length, 2)
  assert.equal(r[0].name, '압축팩')
  assert.equal(r[0].qty, 4)
  assert.equal(r[0].price, 12000)
  assert.equal(r[0].memo, '이불용')
  assert.equal(r[0].category, 'home')
  assert.equal(r[1].name, '고무장갑')
  assert.equal(r[1].price, 3000)
})

test('owner heading and prose skipped', () => {
  const r = parsePaste(`아래는 출국 전에 준비하면 좋은 물품 목록입니다. 참고해 주세요.
**아내**
- 선크림
- USB-C 케이블 (2m) https://www.coupang.com/vp/products/123`)
  assert.equal(r.length, 2)
  assert.equal(r[0].owner, 'wife')
  assert.equal(r[1].name, 'USB-C 케이블')
  assert.equal(r[1].memo, '2m')
  assert.equal(r[1].url, 'https://www.coupang.com/vp/products/123')
})
