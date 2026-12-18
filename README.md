# 짐싸 (Jimssa)

12/26 출국 전까지 부부의 **구매 목록 · 예산 · 캐리어 6개 패킹**을 한 곳에서 관리하는 PWA.
React(Vite) + Supabase + Vercel + 카카오 공유.

## 기능

| 탭 | 내용 |
|---|---|
| 홈 | D-day, 진행률, 오늘 꼭 살 것 / 마감 지난 것, 예산(공동·남편·아내), 캐리어 요약, 카톡 공유 |
| 목록 | 상태·소유·카테고리 필터, 검색, 체크 한 번으로 구매 완료, **📋 붙여넣기 일괄 등록** |
| 일정 | 시작일~출국일 날짜별 타임라인, 온라인 주문 마감(12/23) 표시, 날짜별 쇼핑 동선 |
| 캐리어 | 6개 캐리어 부피(pt)·무게(kg) 게이지, 미배정 물품 "넣기", 기내 필수 / 미국 반입 확인 목록 |
| ⚙️ 설정 | 출국일·마감 기본값, 예산, 이름, 캐리어 한도, 백업 다운로드 |

- 물품 카드: 이름, 카테고리, 소유, 가격×수량, 구매처, 링크(제목·썸네일 자동), 사진 여러 장(자동 200KB 압축), 마크다운 메모
- 마감일을 비워두면 온라인 구매처(쿠팡·네이버 등 또는 링크가 있는 것)는 **12/23**, 오프라인은 **12/25** 가 기본값
- 부피 포인트: S=1, M=3, L=6, XL=10 / 대형 캐리어 40pt, 비즈니스 20pt (설정에서 수정)
- 붙여넣기 파서: 불릿, 번호, 체크박스, `## 제목`(카테고리/남편/아내 인식), 마크다운 표, `x2`/`5개`, `15,000원`/`2만원`, 구매처 이름, 링크를 인식

## 1. 일단 써보기 (로컬 모드, 5분)

```bash
npm install
npm run dev
```

`.env` 가 없으면 **로컬 모드**로 동작합니다 (이 브라우저에만 저장). 부부 공유는 아래 2~3번을 하세요.

## 2. Supabase 설정 (무료)

1. https://supabase.com 에서 새 프로젝트 생성 (Region: Northeast Asia (Seoul))
2. **SQL Editor** 에서 `supabase/schema.sql` → Run, 이어서 `supabase/seed.sql` → Run
3. **Authentication → Users → Add user** 로 두 분 계정 생성 (이메일 + 비밀번호, "Auto Confirm User" 체크)
4. **Authentication → Sign In / Providers → Email** 에서 *Allow new users to sign up* 끄기 (모르는 사람 가입 차단)
5. **Project Settings → API** 에서 `Project URL`, `anon public` 키 복사 → `.env` 에 입력

```bash
cp .env.example .env
# VITE_SUPABASE_URL=..., VITE_SUPABASE_ANON_KEY=...
```

> 무료 프로젝트는 **1주일 동안 사용이 없으면 일시정지**됩니다. 대시보드에서 Restore 하면 데이터는 그대로입니다.
> 출국 후에도 보관하려면 설정 → 💾 백업 다운로드.

## 3. Vercel 배포 (GitHub 자동 배포)

1. https://vercel.com → Add New → Project → 이 GitHub 저장소 Import (Framework: Vite 자동 인식)
2. **Environment Variables** 에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, (선택) `VITE_KAKAO_JS_KEY` 입력 → Deploy
3. 이후 `main` 에 push 하면 자동 배포, 다른 브랜치는 미리보기 URL 생성
4. 링크 미리보기(제목·썸네일)는 `api/og.js` 서버리스 함수가 처리 → Vercel 에서만 동작 (로컬 `npm run dev` 에선 링크만 저장됨)

API 키는 저장소에 올리지 말고 Vercel 환경변수에만 넣으세요. (`.env` 는 `.gitignore` 처리됨)

### 휴대폰에 설치
- **iPhone (Safari)**: 공유 버튼 → 홈 화면에 추가
- **Android (Chrome)**: ⋮ 메뉴 → 홈 화면에 추가 / 앱 설치

처음 열면 "누구세요?" 에서 남편/아내를 고르면 수정 기록에 이름이 남습니다.

## 4. 카카오톡 공유

**텍스트 공유 (설정 없이 바로 됨)** — 홈의 💬 카톡 공유 → 범위(오늘까지/안 산 것/전체) 선택 → 휴대폰 공유창에서 카카오톡 선택 (PC는 클립보드 복사)

**카카오 카드 공유 (선택)**
1. https://developers.kakao.com → 내 애플리케이션 → 애플리케이션 추가
2. 앱 키 → **JavaScript 키** 복사 → Vercel 환경변수 `VITE_KAKAO_JS_KEY` 로 넣고 재배포
3. 플랫폼 → **Web → 사이트 도메인**에 Vercel 고정 도메인(예: `https://jimssa.vercel.app`) 등록 (안 하면 4019 오류)
4. 카카오톡 공유 사용 설정 켜기

SDK 는 v2 (`kakao.min.js 2.7.4`) 를 사용합니다. 카드를 누르면 `#/items?f=today` (오늘까지 살 것) 이 열립니다.

## 구조

```
src/
├─ pages/        Home, Items, Timeline, Luggage, Settings
├─ components/   ItemCard, ItemEditor, PasteImport, StatusChip, LuggageGauge, ShareButton, …
├─ lib/          supabase.ts, backend.ts(Supabase/로컬), store.tsx, parsePaste.ts,
│                imageCompress.ts, kakao.ts, share.ts, derive.ts, dates.ts
└─ styles/       theme.css (다크모드 토큰)
api/og.js        링크 미리보기 (Vercel 함수)
supabase/        schema.sql, seed.sql
```

```bash
npm test        # 붙여넣기 파서 테스트
npm run build
```
