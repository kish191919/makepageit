# MakePageIT Business Manager — Phase 0 분석 및 설계

- 작성일: 2026-12-03
- 범위: 기존 시스템 분석(A), 제안 아키텍처(B), UI/UX(C), DB Migration 계획(D), 구현 로드맵(E), 권고사항(F)
- 상태: **설계안. 승인 전까지 운영 코드·운영 데이터·Stripe·이메일은 변경하지 않음**
- UI Prototype: 별도 캔버스 (보고 메시지의 링크 참조)

> 이 문서의 모든 판단은 2026-12-03 기준 `main` 브랜치 코드를 직접 읽고 내린 것입니다.
> "확인됨"은 코드나 로컬 실행으로 검증한 사실, "추정"은 코드 밖 정보(배포 환경 등)에 대한 추론입니다.

---

## A. Current System Analysis

### A.1 기술 스택 (확인됨)

| 영역 | 현재 |
|---|---|
| Framework | Next.js **14.2.15** App Router, React 18, TypeScript 5 |
| Styling | Tailwind CSS 3.4, Pretendard, `brand`(indigo) / `ink` / `accent` 팔레트 |
| 결제 | `stripe` SDK v22 (서버 전용, `lib/stripe.ts`) |
| 메일 발송 | Resend (`noreply@makepageit.com`) — 트랜잭션 메일 |
| 업무 메일함 | **Zoho Mail** (`admin@makepageit.com`) — 프로모션 메일은 Zoho API로 예약 발송 (`scripts/promo-email/`) |
| 데이터베이스 | **없음.** ORM, DB 드라이버, 마이그레이션 없음 |
| 파일 저장소 | 없음 |
| 테스트 | 없음 (`playwright`는 포트폴리오 썸네일 캡처 스크립트용으로만 설치됨) |
| 분석 | Google Analytics (`G-E8L824V9KE`), IndexNow |
| 배포 | **Vercel (추정)** — `.env.clone.local` 주석이 "Vercel → Project → Settings → Environment Variables"를 언급. `vercel.json` 없음 → Cron 미사용 |

### A.2 프로젝트 구조

```
app/
  (public)  page.tsx, pricing, portfolio/**, contact, privacy, terms, ko/**   ← 공개 사이트 (EN/KO)
  admin/    layout, page(대시보드), customers/**, invoices/**                 ← 기존 관리자
  api/
    admin/  customers, customers/[id], invoices, subscriptions/[id]           ← 관리자 API (Stripe 직결)
    checkout, contact, manage/{request,portal,domain-cancel},
    quote/[token]/checkout, webhooks/stripe
  manage/, ko/manage/                                                        ← 고객 셀프서비스 (매직링크)
  quote/[token], ko/quote/[token]                                            ← 서명된 견적 페이지
  preview/[token], preview/[token]/site                                      ← 비공개 고객 시안
components/  sections/, views/, preview/, template/
lib/         stripe.ts, admin-stripe.ts, admin-auth.ts, quote-token.ts, manage-token.ts,
             previews.ts + previews/*.tsx, templates/*.tsx (포트폴리오 데모), data.ts, i18n.ts
scripts/     promo-email/ (Zoho 파이프라인), leadgen-google-places.mjs, output/ (gitignore, 로컬 전용)
middleware.ts  /admin, /api/admin Basic Auth + /preview noindex 헤더
```

### A.3 데이터베이스 구조

DB가 없습니다. 현재 "데이터"는 네 곳에 흩어져 있습니다.

| 위치 | 담긴 정보 | 한계 |
|---|---|---|
| **Stripe** | 고객(이름·이메일·전화·metadata), 구독, 인보이스, 결제 | 영업·프로젝트·도메인·비용 정보를 둘 곳이 없음. metadata는 key/value 문자열 50개 제한 |
| **Zoho Mail 받은편지함** | 홈페이지 문의(`/api/contact`가 메일로만 전달), 고객과 주고받은 메일 | 문의가 DB에 남지 않음 → Lead 목록이 없음 |
| **코드** (`lib/previews.ts`) | 고객 시안 등록부 (현재 1건) | 배포해야 추가됨. 고객/프로젝트와 연결 없음 |
| **로컬 파일** (`scripts/output/`, `~/.makepageit-promo/`) | 업소록 CSV(~5,000행), 캠페인별 `targets.json`·`schedule-log.json`(약 2,000곳 연락 기록), Google Places 리드 | 사장님 Mac에만 있음. 백업·검색·공유 불가 |

### A.4 인증 시스템

- `/admin/**`, `/api/admin/**`: `middleware.ts`에서 **HTTP Basic Auth** (`ADMIN_BASIC_AUTH_USER/PASS`). 비교는 constant-time, 환경변수 미설정 시 거부(fail-closed) — 좋습니다.
- 그러나 로그아웃·세션 만료·로그인 시도 제한·MFA·감사 기록이 없습니다. 브라우저가 자격증명을 캐시해 매 요청에 자동 첨부합니다.
- 권한 확인이 **middleware 한 곳에만** 있고, 라우트 핸들러·페이지 자체에는 없습니다 (아래 A.10의 보안 문제로 이어짐).
- 고객용: `/manage`는 이메일 매직링크(HMAC, 15분), `/quote/[token]`은 HMAC 서명 토큰(30일), `/preview/[token]`은 추측 불가능한 토큰 + noindex.

### A.5 현재 고객 관리 방식

- `/admin/customers` = Stripe Customer 목록 (정확한 이메일 일치 검색만 가능, 25건 페이지).
- `/admin/customers/[id]` = Stripe 프로필 + metadata 편집기 + 인보이스 50건 + 구독(기간 말 취소/재개 버튼).
- 결제하지 않은 상담 고객, 연락 이력, 프로젝트, 도메인, 이메일 계정, 비용은 **저장할 곳이 없음**.

### A.6 결제 및 구독 시스템 (Stripe — 이미 사용 중)

세 가지 경로가 공존합니다.

1. **공개 요금제 Checkout** (`/api/checkout`): `portfolio-lite` / `portfolio-pro`. 환경변수의 Price ID 사용 (setup, monthly, monthly-no-db, domain 1년차, email $30/yr × 수량, 추가 페이지, 예약 기능). `checkout.session.completed` 웹훅이 1년 뒤 시작하는 도메인 갱신 구독을 별도로 생성.
2. **프로모션 요금제** (BASIC $70/월, PREMIUM $120/월, 제작비 $0, 12개월 약정, 2026-12-31까지): 결제 버튼이 없고 `/contact`로 연결 → 관리자가 **견적(quote)** 을 발행.
3. **관리자 견적/인보이스** (`/admin/invoices/new` → `/api/admin/invoices`):
   - 단건: Stripe 인보이스 즉시 발송, 또는 월/연 구독 Checkout 링크를 Resend로 발송
   - 견적: HMAC 토큰 URL을 메일로 발송 → 고객이 일회/월/연 중 선택 → 그 순간 Stripe 인보이스 또는 Checkout Session 생성
   - 금액은 `price_data`(즉석 상품)로 생성 → **Stripe Price ID로 요금제를 식별할 수 없음.** 요금제·계약 금액은 별도로 기록해야 함

웹훅 (`/api/webhooks/stripe`): 서명 검증 ✓. 처리 이벤트는 `checkout.session.completed`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed` — 모두 **알림 메일 발송**이 주목적이며 저장은 하지 않음.

참고: `.env.clone.local`에 OLD/NEW Stripe 키와 "stripe-clone-prices.mjs"가 언급되어 있습니다 → **Stripe 계정 이전이 진행 중이거나 완료된 것으로 보임** (메모: 운영 법인 CloudMasterIT LLC, Stripe 청구서 이름용 DBA 예정). Stripe Customer ID는 계정마다 다르므로 설계에 반영해야 합니다 (F.6 질문 1).

### A.7 이메일 시스템

| 용도 | 수단 |
|---|---|
| 문의 알림, 결제 알림, 견적·Checkout 링크, 매직링크 | Resend (발송 전용) |
| 고객과 실제 대화, 문의 회신 | Zoho Mail 웹 (admin@makepageit.com) |
| 콜드 아웃리치 | Zoho Mail API (Self Client OAuth, scope: messages.CREATE/READ, accounts.READ) + launchd 피더 |

→ 요구사항 15의 "Gmail 연동"은 실제 환경과 맞지 않습니다. **Zoho Mail API 연동**으로 설계합니다.

### A.8 홈페이지 시안(Preview) 구조

- `lib/previews.ts`의 `clientPreviews[]` 배열: `{ token, clientName, greet, preparedOn, mockup }`.
- 시안 본문은 고객별 TSX 컴포넌트 (`lib/previews/YohanKimCpa.tsx`, `...Proposal.tsx`), `/preview/[token]`(구성안) ↔ `/preview/[token]/site`(시안).
- middleware가 `X-Robots-Tag: noindex`를 붙이고, root layout이 헤더/GA 없이 렌더링.
- 고객의 실제 운영 사이트(sbmnationwide.com 등)는 **이 저장소에 없음** — 별도 호스팅.

→ 시안은 코드로 남기고, DB의 `projects.preview_token`이 이 등록부의 token을 참조하는 방식이 가장 안전합니다(기존 URL 불변).

### A.9 재사용할 수 있는 기존 기능

| 기존 | 재사용 방법 |
|---|---|
| `lib/stripe.ts`, `lib/admin-stripe.ts` | Billing 화면의 인보이스·Checkout 발행에 그대로 사용 |
| 견적 발행 폼 + `/quote/[token]` | 유지. 발행 시 DB에 `quotes` 기록만 추가 |
| Stripe 웹훅 서명 검증 | 유지하고 그 뒤에 이벤트 저장·중복 방지 계층 추가 |
| Resend + `lib/emails/*` | 관리자 일일 요약 메일에 재사용 |
| `formatAmount`, `escapeHtml` | 그대로 |
| `/admin` layout 분리 (root layout의 `isAdmin` 분기) | 그대로 — 공개 사이트 헤더/GA 미노출 확인됨 |
| `robots: noindex` (admin layout) | 유지 + `X-Robots-Tag` 헤더 추가 |
| Preview 등록부 | 프로젝트에서 token으로 참조 |
| Zoho OAuth 클라이언트 코드 (`zoho-schedule.mjs`) | 토큰 갱신 로직을 서버 모듈로 이식 (별도 read-only 토큰) |
| Tailwind slate 기반 관리자 스타일 | 디자인 토큰으로 정리해 확장 |

### A.10 기존 시스템의 문제점

**🔴 보안 — 즉시 조치 권장 (로컬 dev 서버에서 재현 확인)**

1. **Next.js 14.2.15 middleware 우회 (CVE-2025-29927).** 요청 헤더 `x-middleware-subrequest: middleware:middleware:middleware:middleware:middleware`를 붙이면 middleware가 실행되지 않아 Basic Auth를 건너뜁니다. 로컬에서 `/api/admin/customers`가 401 대신 핸들러까지 도달함을 확인했습니다. 운영에서 성공하면 고객 목록 조회, 인보이스 발행, 구독 취소가 인증 없이 가능합니다. Vercel은 자사 호스팅 배포를 플랫폼 단에서 차단한다고 공지했으나, **운영 환경은 허락 없이 시험하지 않았습니다.** → 14.2.25 이상(최신 14.2.x)으로 업그레이드 필요.
2. **점(.)이 포함된 경로는 인증을 건너뜀.** `middleware.ts`의 matcher `/((?!_next/static|_next/image|favicon.ico|.*\..*).*)`가 경로 어디든 `.`이 있으면 middleware를 실행하지 않습니다. 로컬에서 `/api/admin/customers/cus_test.x` GET과 `/api/admin/subscriptions/sub_test.x` PATCH가 인증 없이 핸들러에 도달했습니다. Stripe ID에는 점이 없어 지금 당장 데이터 유출로 이어지지는 않지만, 앞으로 `/api/admin/documents/contract.pdf` 같은 라우트를 만들면 **그대로 공개**됩니다.
3. **CSRF 가능성 (추정, 브라우저 미검증).** Basic Auth 자격증명은 브라우저가 교차 사이트 요청에도 붙이고, `/api/admin/*`는 Origin/Content-Type을 확인하지 않으며 `request.json()`은 `text/plain` 본문도 파싱합니다. 관리자가 로그인한 브라우저로 악성 페이지를 열면 인보이스 발행·구독 취소 요청이 위조될 수 있습니다.
4. 권한 검사가 middleware에만 있음 (페이지·API·Server Action 자체 검사 없음).

**🟠 결제 데이터 무결성**

5. **웹훅 중복 처리.** 이벤트 ID 기록이 없어 Stripe 재전송 시 알림 메일이 중복 발송됩니다. 도메인 갱신 구독 생성은 `idempotencyKey`를 쓰지만 Stripe 멱등키는 24시간 후 만료되고 Stripe는 최대 3일간 재전송하므로, 메일 발송 실패로 500이 반환되면 **24시간 뒤 재전송에서 도메인 갱신 구독이 두 번 생성될 수 있습니다.**
6. **견적 토큰 재사용.** 견적은 저장되지 않는 무상태 토큰이라, 고객이 "결제" 버튼을 두 번 누르면 Stripe 인보이스가 두 장 생깁니다. 어떤 견적을 누구에게 얼마로 보냈는지 기록도 남지 않습니다.
7. `/manage`는 `customers.list({ email, limit: 1 })`로 첫 번째 고객만 선택 → 같은 이메일의 Stripe 고객이 둘이면 엉뚱한 포털이 열릴 수 있음.
8. 프로모션 고객의 구독은 `price_data`로 만들어져 요금제 식별 정보가 Stripe에 없음.

**🟡 운영**

9. 문의가 DB에 저장되지 않음 → 문의 메일을 놓치면 Lead가 사라짐.
10. 도메인 만료일·이메일 계정·호스팅 정보를 기록하는 곳이 없음 → **도메인 만료로 고객 사이트가 멈출 위험이 가장 큼.**
11. 아웃리치 기록이 로컬 Mac에만 있음 (백업 없음).
12. 테스트·CI 없음. Stripe test/live 구분은 환경변수에만 의존.

### A.11 관리자 기능 추가 시 위험

| 위험 | 대응 |
|---|---|
| 공개 사이트 회귀 | 관리자 코드는 `app/admin`, `app/api/admin`, `lib/admin/**`, `components/admin/**`에만. 공개 쪽 변경은 `/api/contact`(문의 DB 저장, 실패해도 메일은 발송)와 웹훅 하나뿐 |
| 운영 Stripe 데이터 변경 | 동기화는 **읽기 전용**. 쓰기(인보이스 발행, 구독 취소)는 기존 기능 그대로 + 확인창 + 감사 기록. 테스트는 test mode 키만, live 키 감지 시 테스트 중단 |
| DB 장애가 결제·문의를 막음 | 웹훅과 문의 API에서 DB 쓰기는 기존 동작 **뒤에** 실행. DB 실패해도 기존 메일 발송은 그대로 |
| Vercel 서버리스 커넥션 고갈 | 커넥션 풀러(pgbouncer/Supavisor transaction mode) 사용 |
| 기존 URL 변경 | `/admin/invoices`는 `/admin/billing`으로 리다이렉트만 추가, 나머지 공개 URL 불변 |
| SEO | `/admin`은 이미 sitemap·robots 대상 아님. noindex 헤더 추가 |

---

## B. Proposed Architecture

### B.1 전체 구조

**같은 Next.js 앱 안에 둡니다.** 별도 서비스·마이크로서비스는 만들지 않습니다.

```
Browser (admin)
   │  session cookie (httpOnly, Secure, SameSite=Strict)
   ▼
Next.js on Vercel
   ├─ middleware.ts ─ 1차 관문: /admin, /api/admin 세션 쿠키 존재 확인 + noindex 헤더
   ├─ app/admin/**  ─ Server Components (읽기) ─┐
   ├─ Server Actions (쓰기) ────────────────────┼─ requireAdmin() ← 2차 관문 (모든 진입점에서 DB 세션 검증)
   ├─ app/api/admin/files/[id] (서명 URL 발급) ─┘
   ├─ app/api/webhooks/stripe ─ 서명 검증 → integration_events 저장(중복 차단) → 처리
   ├─ app/api/cron/* ─ Vercel Cron (CRON_SECRET 헤더 검증)
   └─ lib/admin/** ─ 도메인 로직 (MRR, 상태, 배분) — 순수 함수, 단위 테스트
          │
          ├─ Postgres (Drizzle ORM)  ← 시스템의 기준 데이터
          ├─ Private object storage  ← 계약서·첨부파일 (서명 URL 60초)
          ├─ Stripe API              ← 결제의 기준 데이터. 로컬은 미러
          ├─ Zoho Mail API           ← 메일 메타데이터 읽기 전용 (Phase 4)
          └─ Resend                  ← 관리자 알림/요약 메일
```

**기준 데이터(Source of Truth) 원칙**

| 데이터 | 기준 | 로컬 DB 역할 |
|---|---|---|
| Stripe 결제·구독·인보이스 | Stripe | 미러 (검색·집계용). 웹훅 + 야간 대사(reconcile) |
| 수동 결제 (Zelle, Check, ACH...) | 로컬 DB | 원본 |
| 고객·연락처·영업·프로젝트·서비스·도메인·계약·비용·작업 | 로컬 DB | 원본 |
| 시안 | 코드 (`lib/previews.ts`) | token 참조만 |
| 메일 | Zoho | 메타데이터 미러 |

### B.2 인프라 선택 (승인 필요)

| 항목 | 권장 | 대안 | 이유 |
|---|---|---|---|
| DB | **Supabase Postgres** | Neon (Vercel Marketplace) | DB + 비공개 Storage + 서명 URL을 한 서비스로. 소규모 무료/저가. 일일 백업·PITR(유료) |
| 파일 | **Supabase Storage (private bucket)** | Vercel Blob | 비공개 버킷 + 서명 URL 기본 지원 |
| ORM | **Drizzle** + `postgres` 드라이버 | Prisma | 의존성 가볍고, SQL 마이그레이션 파일을 직접 검토 가능, 서버리스 콜드스타트 작음 |
| 검증 | **Zod** | — | Server Action 입력 검증 |
| 인증 | **자체 세션 인증** (아래 B.6) | Supabase Auth | 관리자 1~몇 명. 외부 의존 최소화, DB에 세션 테이블 |
| 스케줄 | **Vercel Cron** | GitHub Actions | 기존 배포 그대로. Hobby 플랜도 하루 1회 가능 |

Supabase를 쓰더라도 **브라우저에서 Supabase에 직접 접근하지 않습니다.** anon key를 쓰지 않고, 모든 접근은 서버에서만. 모든 테이블에 RLS를 켜고 정책을 두지 않아(=전부 거부) 키 유출 시 방어선을 하나 더 둡니다.

### B.3 Routing

| 페이지 | URL | 비고 |
|---|---|---|
| Login | `/admin/login` | middleware 예외. MFA 단계 `/admin/login/mfa` |
| Dashboard | `/admin` | 기존 교체 |
| Customers | `/admin/customers` | 기존 교체 (Stripe 목록 → DB 목록) |
| Customer Details | `/admin/customers/[id]?tab=overview` | `[id]`는 내부 UUID. 기존 `cus_...` URL은 매칭 고객으로 리다이렉트 |
| Leads | `/admin/leads?view=table\|board` | 데이터는 `opportunities` |
| Lead Details | `/admin/leads/[id]` | |
| Projects | `/admin/projects`, `/admin/projects/[id]` | |
| Services | `/admin/services?tab=domains\|email\|hosting\|all` | 도메인 관리는 탭 |
| Billing | `/admin/billing?tab=overview\|invoices\|payments\|subscriptions\|expenses\|reconcile` | 기존 `/admin/invoices` → 리다이렉트, `/admin/invoices/new` → `/admin/billing/invoices/new` (폼 재사용) |
| Tasks | `/admin/tasks?view=today\|upcoming\|overdue\|done\|all` | |
| Settings | `/admin/settings?tab=catalog\|notifications\|security\|integrations` | |

기존 공개 URL(`/`, `/ko/**`, `/portfolio/**`, `/preview/**`, `/quote/**`, `/manage/**`, `/api/checkout`, `/api/webhooks/stripe`)은 변경하지 않습니다.

### B.4 Frontend Architecture

- `app/admin/(auth)/login` — 별도 레이아웃 (사이드바 없음)
- `app/admin/(app)/layout.tsx` — Sidebar + Header, `await requireAdmin()` 호출
- 읽기: Server Components에서 `lib/admin/queries/*` 직접 호출 (API 왕복 없음)
- 쓰기: `app/admin/**/actions.ts` Server Actions (Next 14는 Server Action에 Origin 검사를 기본 적용 → CSRF 방어)
- 목록 상태(검색, 필터, 정렬, 페이지)는 **URL searchParams** → 새로고침·공유·뒤로가기 보존
- 클라이언트 컴포넌트는 최소: 인라인 편집, 드로어(Quick Add), 탭 전환, 복사 버튼, 전역 검색(⌘K)
- `components/admin/ui/`: Button, Badge(StatusBadge), DataTable, Tabs, Drawer, Field/Form, EmptyState, Money, DateCell, CopyButton, KpiBar — 라이브러리 추가 없이 Tailwind로 작성
- 상태 배지 색상과 라벨은 `lib/admin/status.ts` 한 곳에서 정의

### B.5 Backend Architecture

```
lib/admin/
  db/            schema.ts (Drizzle), client.ts (server-only), migrations/
  auth/          session.ts, password.ts (scrypt), totp.ts, require-admin.ts, rate-limit.ts
  queries/       customers.ts, opportunities.ts, dashboard.ts, billing.ts ...  (읽기, 페이지네이션)
  services/      convert-lead.ts, record-payment.ts, renew-domain.ts ...      (트랜잭션 + audit)
  domain/        money.ts, mrr.ts, allocation.ts, status.ts, renewal.ts      (순수 함수, 테스트 대상)
  stripe/        sync.ts (object → row upsert), reconcile.ts, backfill.ts
  zoho/          client.ts, sync-mail.ts  (Phase 4)
  notify/        generate.ts (dedupe_key), digest-email.ts
  audit.ts       writeAudit(tx, actor, action, entity, before, after)
```

모든 쓰기 서비스는 `db.transaction(async (tx) => { ...; await writeAudit(tx, ...) })` 형태로 업무 변경과 감사 기록을 한 트랜잭션에 묶습니다.

### B.6 Authentication & Authorization

- `admin_users`: email, password_hash (Node `crypto.scrypt`, 의존성 없음), totp_secret (AES-256-GCM 암호화, 키는 env), role, disabled_at
- 로그인: 이메일+비밀번호 → TOTP 6자리 → `admin_sessions` 행 생성, 쿠키에는 랜덤 256-bit 토큰 (DB에는 SHA-256 해시만 저장)
- 세션: 유휴 12시간, 절대 7일. 로그아웃 = DB 행 삭제. "모든 기기 로그아웃" 지원
- 로그인 제한: `login_attempts` 테이블 — IP+이메일 기준 15분에 5회 실패 시 잠금
- 계정 생성: 공개 가입 없음. 최초 Owner는 CLI 스크립트(`scripts/admin/create-owner.mjs`)로만 생성
- 권한: `role` enum (`owner`, `admin`, `sales`, `developer`, `billing`, `readonly`)과 `can(role, action)` 함수만 만들고, **역할 관리 화면은 만들지 않음**. 초기 사용자는 owner 한 명
- 검사 위치: middleware(쿠키 존재만, 빠른 차단) + **`requireAdmin()`을 레이아웃·모든 Server Action·모든 Route Handler·파일 다운로드에서 호출** (middleware 단독 의존 금지 — A.10 1·2번 교훈)
- 전환: 새 로그인을 배포·검증하는 동안 Basic Auth를 바깥 관문으로 잠시 유지 → 검증 후 제거

### B.7 외부 시스템 연동 구조

**Stripe** (Phase 3)
1. 웹훅: 서명 검증 → `integration_events`에 `(source='stripe', external_id=event.id)` UNIQUE insert → 이미 있으면 200 반환하고 끝 → 처리 시 **payload를 믿지 않고 Stripe API로 객체를 다시 조회**해 upsert (순서 뒤바뀜 해결: 항상 최신 상태로 덮어씀) → 기존 알림 메일은 최초 1회만 발송 → 실패 시 `status='failed'`, `attempts++`, 500 반환하여 Stripe 재시도
2. 야간 대사(cron): 지난 48시간에 바뀐 인보이스·구독·환불을 목록 조회해 누락분 보정
3. 초기 백필: 읽기 전용 스크립트. Stripe 고객은 `stripe_customer_links`로 내부 고객에 **수동 연결**. 이메일이 같으면 "후보"로만 제안, 자동 병합 없음
4. test/live 구분: 모든 Stripe 미러 행에 `livemode boolean`, `stripe_account text` 저장. 화면 상단에 Test 모드 배지. 개발·Preview 배포는 test 키 + 별도 DB

**Zoho Mail** (Phase 4)
- 프로모션용 토큰과 **별도의 읽기 전용 Self Client 토큰** (`ZohoMail.messages.READ`, `ZohoMail.folders.READ`)
- 대상: admin@makepageit.com 의 받은편지함·보낸편지함만. 수집하는 것: messageId, threadId, folder, from/to, subject, 날짜, 첨부 유무. **본문 전체는 저장하지 않음** (원문은 Zoho 링크로 열기)
- 연락처 이메일과 일치하면 `activities`(source='zoho')로 고객에 연결, `(source, external_id)` UNIQUE로 중복 차단
- 일치하지 않는 받은편지함 메일은 "분류 대기함"에서 관리자가 연결하거나 Lead로 등록. 프로모션 발송분(보낸편지함 중 아웃리치)은 수집 제외
- 자동 발송 없음

**Calendar** (Phase 4)
- 1단계: 비공개 **ICS 피드** (`/api/admin/calendar.ics?key=...`) — 작업·후속연락·갱신일을 Google/Zoho/Apple 캘린더에서 구독. OAuth 불필요. 이벤트 제목에는 고객 약칭만, 연락처·금액은 넣지 않음
- 2단계(필요 시): Google Calendar API 단방향 쓰기, `external_event_id` 저장

### B.8 Notification Architecture

```
Vercel Cron (매일 12:00 UTC ≈ 07:00 ET)
  → /api/cron/daily (CRON_SECRET 확인)
     1. generate: 규칙별 대상 조회 → notifications insert ... ON CONFLICT (dedupe_key) DO NOTHING
        dedupe_key 예: "domain:<id>:expires:2027-03-01:t-30"
     2. 상태 갱신: 기한 지난 미결제 인보이스 → overdue (Stripe 미러는 Stripe 상태 유지, 파생 플래그만)
     3. digest: 새 알림이 있으면 관리자에게 요약 메일 1통 (Resend)
     4. job_runs 테이블에 시작/종료/오류 기록 → 실패 시 다음 실행 때 대시보드에 표시
```

- 갱신 알림 시점 기본값 `[60, 30, 14, 7, 1, 0]`, Settings에서 변경
- 알림은 읽음 처리 / 해결 처리(연결된 작업 완료 시 자동 해결)
- 고객에게 가는 메일, 자동 갱신, 서비스 정지, 결제 요청은 **자동 실행하지 않음** — 알림과 작업만 생성

### B.9 Database ERD

```mermaid
erDiagram
  customers ||--o{ customer_contacts : has
  contacts  ||--o{ customer_contacts : "belongs to"
  customers ||--o{ opportunities : has
  customers ||--o{ websites : owns
  customers ||--o{ projects : has
  opportunities ||--o| projects : "won into"
  websites  ||--o{ projects : "built by"
  websites  ||--o{ domains : "served at"
  customers ||--o{ domains : has
  domains   ||--o{ domain_renewals : "renewal log"
  customers ||--o{ email_accounts : has
  domains   ||--o{ email_accounts : on
  customers ||--o{ customer_services : uses
  service_catalog ||--o{ customer_services : "type of"
  websites  ||--o{ customer_services : for
  customers ||--o{ contracts : signs
  contracts ||--o{ contract_items : "snapshot"
  contracts ||--o| contracts : supersedes
  customers ||--o{ subscriptions : has
  contracts ||--o{ subscriptions : "billed by"
  customers ||--o{ invoices : billed
  subscriptions ||--o{ invoices : generates
  invoices  ||--o{ payments : "paid by"
  customers ||--o{ payments : pays
  expenses  ||--o{ expense_allocations : "split to"
  customers ||--o{ expense_allocations : bears
  customers ||--o{ activities : timeline
  customers ||--o{ tasks : has
  projects  ||--o{ tasks : has
  customers ||--o{ documents : files
  customers ||--o{ quotes : sent
  opportunities ||--o{ quotes : for
```

### B.10 핵심 테이블 정의 (요약)

공통 컬럼: `id uuid pk default gen_random_uuid()`, `created_at timestamptz`, `updated_at timestamptz`, 수정 가능한 업무 테이블은 `archived_at timestamptz null`. 금액은 모두 `bigint` **cents** + `currency char(3) default 'usd'`. 갱신·만기·마감 같은 날짜는 `date`, 사건 시각은 `timestamptz`(UTC 저장, 화면은 `America/New_York`).

| 테이블 | 주요 컬럼 | 제약·인덱스 |
|---|---|---|
| **customers** | display_name, legal_name, business_type, lifecycle_status(enum 9종), preferred_lang(ko/en), preferred_contact, address jsonb(구조화), source, requirements, internal_notes, first_contact_on, archived_at | `lifecycle_status` idx, `pg_trgm` GIN(display_name, legal_name) |
| **contacts** | full_name, email (citext), phone_e164, title, notes | email idx (UNIQUE 아님 — 같은 사람 여러 회사 허용) |
| **customer_contacts** | customer_id, contact_id, role(owner/billing/website/it/other), is_primary | UNIQUE(customer_id, contact_id); 고객당 primary 1개 partial unique |
| **opportunities** | customer_id, title, stage(enum 10종), source(enum 8종), interested_services text[], est_setup_cents, est_monthly_cents, probability, last_contacted_at, next_follow_up_on, lost_reason, won_at, closed_at, preview_token | (stage, next_follow_up_on) idx |
| **quotes** | customer_id, opportunity_id, stripe_customer_id, token_hash, payload jsonb, sent_at, expires_at, accepted_cadence, stripe_invoice_id / checkout_session_id | token_hash UNIQUE — 재발행·중복결제 방지 근거 |
| **websites** | customer_id, label, production_url, hosting_provider, hosting_plan, deployment_url, account_owner(makepageit/customer), mgmt_url, backup_status, last_verified_at | |
| **projects** | customer_id, website_id, opportunity_id, name, type, status(enum 13종), start_on, due_on, completed_on, contract_cents, page_count, preview_token, production_url, requirements, sitemap jsonb, notes | (status) idx |
| **project_checklist_items** | project_id, phase, label, done_at, sort | 진행률 = 완료/전체 |
| **service_catalog** | code UNIQUE, name, category, description, default_price_cents, default_interval(month/year/one_time), default_cost_cents, active | 코드 하드코딩 없음 |
| **customer_services** | customer_id, website_id, catalog_id, label, provider, external_ref, status(enum 6종), start_on, renews_on, ends_on, price_cents, interval, cost_cents, cost_interval, included_in_plan, auto_renew, expense_id(공유 비용 연결), notes | (renews_on) idx, (customer_id, status) idx |
| **domains** | name citext UNIQUE, customer_id, website_id, customer_service_id, registrar, ownership(makepageit/customer), registered_on, expires_on, auto_renew, registration_cost_cents, renewal_cost_cents, customer_charge_cents, dns_provider, mgmt_url, status, last_verified_at, notes | (expires_on) idx |
| **domain_renewals** | domain_id, renewed_on, previous_expires_on, new_expires_on, cost_cents, method(auto/manual), verified_by, verified_at | 갱신 "완료"는 이 행이 있을 때만 |
| **email_accounts** | customer_id, domain_id, address citext UNIQUE, display_name, provider, plan, kind(mailbox/alias/group), status, created_on, renews_on, cost_cents, cost_interval, charge_cents, included_in_plan, notes | 비밀번호 컬럼 없음 |
| **contracts** | customer_id, name, status(draft/active/ended/cancelled/superseded), start_on, end_on, min_term_months, renewal_terms, plan_label, list_monthly_cents, discount_label, monthly_cents, setup_cents, billing_interval, payment_terms, cancellation_terms, signed_document_id, supersedes_id, signed_at | **signed 후 수정 불가** — 변경 = 새 버전 행 + 이전 행 superseded |
| **contract_items** | contract_id, catalog_id, label, qty, unit_cents, interval, included | 계약 당시 스냅샷 (카탈로그 가격 변경 영향 없음) |
| **subscriptions** | customer_id, contract_id, source(stripe/manual), stripe_subscription_id, stripe_account, livemode, status, interval, interval_count, amount_cents, current_period_end, cancel_at, canceled_at | UNIQUE(stripe_account, stripe_subscription_id) |
| **invoices** | customer_id, subscription_id, source, stripe_invoice_id, number, period_start, period_end, issued_on, due_on, amount_due_cents, amount_paid_cents, amount_remaining_cents, status(enum 10종), hosted_url, livemode | UNIQUE(stripe_account, stripe_invoice_id); (status, due_on) idx |
| **payments** | customer_id, invoice_id, kind(payment/refund), method(stripe/card/ach/zelle/bank/check/cash/other), amount_cents(양수), fee_cents, paid_on, reference, stripe_charge_id / refund_id, receipt_document_id, voided_at, void_reason | UNIQUE(stripe_charge_id), UNIQUE(stripe_refund_id). 수동 결제는 삭제 대신 void |
| **expenses** | vendor, category, label, amount_cents, interval, starts_on, ends_on, customer_id(직접비), customer_service_id, allocation(direct/equal_active/manual), is_estimate | |
| **expense_allocations** | expense_id, customer_id, share_bp(1/100 %) | allocation='manual'일 때만. 합계 10000 검사 |
| **activities** | customer_id, opportunity_id, project_id, kind(enum), occurred_at, summary, body, source(manual/system/stripe/zoho), external_id, actor_id | UNIQUE(source, external_id) WHERE external_id NOT NULL; (customer_id, occurred_at desc) |
| **tasks** | title, type(enum 14종), customer_id, project_id, customer_service_id, opportunity_id, description, due_on, priority, status, remind_at, completed_at, est_minutes, actual_minutes, is_request, request_received_on, billable_cents, included_in_plan, customer_notified_at | (status, due_on) idx |
| **documents** | customer_id, entity_type, entity_id, kind(enum), filename, mime, size_bytes, sha256, storage_key, uploaded_by | storage_key는 추측 불가능한 UUID 경로 |
| **notifications** | kind, entity_type, entity_id, title, due_on, dedupe_key UNIQUE, read_at, resolved_at | |
| **integration_events** | source, external_id, type, livemode, payload jsonb, received_at, processed_at, status, attempts, last_error | UNIQUE(source, external_id) |
| **job_runs** | job, started_at, finished_at, status, stats jsonb, error | |
| **audit_logs** | actor_id, action, entity_type, entity_id, before jsonb, after jsonb, ip, user_agent, at | append-only (UPDATE/DELETE 권한 회수) |
| **admin_users / admin_sessions / login_attempts** | B.6 | |
| **settings** | key UNIQUE, value jsonb | 갱신 알림 시점, 시간당 비용, Stripe 수수료 추정률 |

**요구안 대비 통합·조정한 것**

| 요구안 | 조정 | 이유 |
|---|---|---|
| `refunds` 별도 | `payments.kind='refund'` | 입금·환불을 한 원장에서 합산 — 실제 입금액 계산이 단순해짐 |
| Lead와 Customer 분리 | `customers.lifecycle_status` + `opportunities` | 고객 엔티티 하나 유지(요구 7), 기존 고객의 추가 제작도 opportunity로 |
| `admin_settings` | `settings` | 이름만 |
| Hosting 별도 테이블 | `websites`(호스팅 정보) + `customer_services`(청구·비용·갱신) | 호스팅은 사이트에 붙는 속성. 따로 두면 중복 |
| 시간 기록 테이블 | `tasks.actual_minutes` | 1인 운영 규모. 필요 시 `time_entries` 추가 |
| — (추가) | `quotes`, `domain_renewals`, `project_checklist_items`, `job_runs`, `customer_contacts` | 중복 결제 방지, 갱신 확인 분리, 진행률 근거, 스케줄 실패 추적, 다대다 연락처 |

### B.11 핵심 계산 정의

| 지표 | 정의 |
|---|---|
| **MRR** | 상태가 active/past_due인 구독의 `amount_cents`를 월로 환산(year ÷ 12)한 합. 일회성 제외. Stripe·수동 구독 모두 포함 |
| **Contracted MRR** | active 계약의 `monthly_cents` 합. MRR과 다르면 "계약 금액 ≠ 청구 금액" 경고 |
| **Expected this month** | 이번 달 `due_on`인 인보이스 + 수동 구독의 이번 달 예정 청구 |
| **Collected** | 이번 달 `paid_on`인 payment 합 − refund 합 (실제 날짜 기준) |
| **Outstanding** | status ∈ (open, partially_paid)의 `amount_remaining` 합 |
| **Overdue** | Outstanding 중 `due_on < today` 만. 기한 전 미결제는 overdue 아님 |
| **Monthly cost per customer** | 직접비(월 환산) + equal_active 공유비 ÷ 그 달 active 고객 수 + manual 배분 + 실제 Stripe 수수료(미러된 `fee_cents`, 없으면 추정률 — **추정** 표시) |
| **Gross profit (direct)** | MRR − 위 비용. 인건비 미포함 |
| **Gross profit (incl. labor)** | 위 − `actual_minutes × 시간당 비용`. 별도 열로 표시해 혼동 방지 |

순수 함수로 `lib/admin/domain/`에 두고 단위 테스트합니다.

---

## C. UI/UX Proposal

UI Prototype 캔버스에 다음 화면을 담았습니다: Dashboard, Customers, Customer Details(탭 전환 동작), Leads(Table/Board 전환), Projects, Services(도메인 갱신 목록 포함), Billing, Tasks. 샘플 데이터는 가상의 업체명이며 화면 상단에 "Sample data"로 표시했습니다.

설계 원칙
- 사이드바 8개 메뉴 고정, 220px. 태블릿 이하에서는 상단으로 접힘
- 상단 바: 전역 검색(⌘K — 고객명·회사·이메일·전화·도메인·URL), Quick Add(고객/Lead/작업/결제/서비스), 알림, 프로필·로그아웃
- KPI는 카드 그리드 대신 **한 줄 요약 바** (높이 72px)
- 표: 행 높이 40px, 숫자 우측 정렬·tabular-nums, 열 표시 토글, 정렬은 서버 측
- 상태 배지: 상태 종류별로 같은 의미에 같은 색 (green=정상, amber=주의, red=조치 필요, slate=종료, indigo=진행 중)
- Customer Details: 상단 요약 헤더(연락처 복사, 사이트 열기, 다음 결제일, 가장 가까운 갱신) + 탭 7개. Overview 탭에서 "열린 작업 / 최근 활동 / 서비스 요약 / 결제 요약"이 한 화면에 보여 탭 이동 없이 대부분 확인
- 인라인 편집: 상태·다음 연락일·메모는 클릭해서 바로 수정. 금액·계약은 드로어 폼 + 확인
- Kanban은 드래그 대신 카드의 단계 선택(키보드 접근 가능). 드래그는 Phase 5 이후 선택 사항

---

## D. Database Migration Plan

### D.1 재사용/추가/변경

| 구분 | 내용 |
|---|---|
| 기존 재사용 테이블 | 없음 (DB 없음) |
| 추가 테이블 | B.10 전체. Phase별로 나눠 생성 (E 참고) |
| 변경 테이블 | 없음 |
| 외부 데이터 변경 | **없음.** Stripe는 읽기만. Stripe metadata에 내부 ID를 쓰는 것도 하지 않음(연결은 로컬 `stripe_customer_id`로) |

### D.2 데이터 가져오기 (모두 멱등, dry-run 먼저)

| 원천 | 방식 | 시점 |
|---|---|---|
| 기존 실제 고객 | 관리자가 직접 입력 (현재 규모가 작아 가장 정확) + Stripe 고객 목록에서 "가져오기" 버튼 | Phase 1 |
| Stripe 고객·구독·인보이스·결제 | `scripts/admin/stripe-backfill.mjs --dry-run` → 미리보기 → 실행. `stripe_*_id` UNIQUE로 재실행 안전 | Phase 3 |
| `lib/previews.ts` | 프로젝트 생성 시 드롭다운으로 token 선택 | Phase 2 |
| 도메인·이메일 계정 | 등록 업체 대시보드 보고 수동 입력 (CSV 가져오기 지원) | Phase 2 |
| 아웃리치 기록 (`scripts/output`) | Leads로 넣지 않음. 선택 시 `outreach_contacts`(email, business, campaign, sent_at)만 가져와 "이미 연락함" 표시·회신 시 Lead 전환용 | Phase 4, 선택 |

### D.3 Migration 실행 절차

1. Drizzle가 SQL 생성 → **사람이 SQL 검토** → `lib/admin/db/migrations/NNNN_*.sql` 커밋
2. 로컬 Postgres(또는 Supabase dev 프로젝트)에 적용 → 테스트
3. Preview 배포 + 별도 staging DB에 적용
4. 운영 DB 적용은 **승인 후** 수동 실행 (`pnpm db:migrate` 같은 자동 배포 훅에 묶지 않음)
5. 모든 마이그레이션은 additive (테이블·컬럼 추가). 컬럼 삭제·이름 변경은 expand → backfill → contract 3단계로 별도 릴리스

### D.4 데이터 보존

- 고객 삭제 = `archived_at` 설정. 하드 삭제는 계약·인보이스·결제가 없는 레코드에 한해 Owner만, 확인 문구 입력 후
- FK: 결제·인보이스·계약·문서 → customers는 `ON DELETE RESTRICT`. 하위 메모성 데이터(checklist 등)만 CASCADE
- 수동 결제 수정·취소는 void + audit (원본 금액 보존)
- 계약은 서명 후 불변, 변경은 새 버전
- 백업: Supabase 일일 백업 + 주 1회 `pg_dump`을 별도 저장소(암호화)에 보관 → 분기마다 복구 리허설

### D.5 Rollback Plan

| 단계 | 롤백 |
|---|---|
| 신규 테이블 생성 | 새 테이블만 있으므로 기존 기능 영향 없음. 앱 롤백(Vercel Instant Rollback)만으로 충분. 테이블은 남겨 둠 |
| 새 관리자 화면 | `ADMIN_V2=off` 환경변수로 기존 Stripe 직결 화면으로 되돌리는 기간을 2주 둠 |
| 웹훅 변경 | 새 처리기는 기존 메일 발송 뒤에 실행 + try/catch. 문제 시 env 플래그로 저장 단계만 끔 |
| `/api/contact` DB 저장 | 메일 발송 성공 후 best-effort insert. 플래그로 끔 |
| 데이터 가져오기 | 가져오기 배치 ID(`import_batch`)를 행에 기록 → 배치 단위 삭제 가능 |

### D.6 운영 환경 영향

- 공개 페이지: 변경 없음 (문의 API·웹훅의 추가 저장 단계만)
- Stripe: 읽기 API 호출 증가(백필·야간 대사, 레이트 리밋 범위 내). 쓰기 없음
- 비용: Supabase Free~Pro($25/월), Vercel Cron 무료 범위
- 신규 환경변수: `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`(서버 전용), `SESSION_SECRET`, `TOTP_ENC_KEY`, `CRON_SECRET`, (Phase 4) `ZOHO_CRM_*`, `CALENDAR_FEED_KEY`

---

## E. Implementation Roadmap

### Phase 0.5 — 보안 핫픽스 (DB 없이, 최우선, 0.5일)

| 항목 | 내용 |
|---|---|
| 범위 | Next 14.2.x 최신 패치로 업그레이드, matcher의 점(.) 우회 제거(`/admin/:path*`, `/api/admin/:path*`를 명시적으로 포함), `/api/admin/*` 쓰기 요청에 Origin + `content-type: application/json` 검사, 각 admin route handler에 `checkBasicAuth` 직접 호출(이중 확인), 관리자 응답에 `X-Robots-Tag: noindex` |
| 변경 파일 | `package.json`, `package-lock.json`, `middleware.ts`, `lib/admin-auth.ts`, `app/api/admin/**/route.ts` |
| 테스트 | 로컬에서 A.10의 재현 요청 4종이 모두 401, 공개 페이지·preview·quote·checkout 빌드 및 수동 확인 |
| 완료 기준 | 재현 요청 전부 차단 + `next build` 성공 + 공개 페이지 스모크 테스트 |
| 위험 | Next 패치 업그레이드 회귀 — 14.2 범위 내라 낮음. 배포는 승인 후 |
| 결과 (2026-12-03, 로컬) | 구현 완료, 커밋·배포 전. Next 14.2.35, `lib/admin-guard.ts`(`guardAdminApi`, `requireAdminPage`), API 4개 파일·admin layout/page 7개에 적용. `tsc`·`next build` 통과. `next start`로 재현 요청 전부 401, 교차 출처 쓰기 403, text/plain 415, 정상 동일 출처 요청 통과, 공개 페이지·preview 200 확인 |
| 남은 위험 | **Next 14.2 계열은 지원이 끝났습니다.** 14.2.35에도 `npm audit` 기준 미해결 공지 26건(치명 3건: Image Optimization RCE 2건, Windows 서버 RCE 1건)이 남아 있습니다. 상당수는 자체 호스팅 환경만 해당하고 Vercel 환경은 일부 완화되지만, 이 문서에서 확인하지는 않았습니다. 모두 해결하려면 Next 15.5.29 이상이 필요합니다. 15는 큰 변경이 있는 업그레이드(React 19, `params`/`headers()` 비동기화)이므로 별도 단계(Phase 0.6)로 진행합니다 |

### Phase 0.6 — Next 15.5 업그레이드

| 항목 | 내용 |
|---|---|
| 범위 | next 14.2.35 → 15.5.29, react/react-dom 18 → 19, @types/react(-dom) 19. `params`, `searchParams`, `headers()`를 비동기로 변경(파일 22개). `requireAdminPage()`를 async로 바꾸고 모든 호출에 `await` 추가 |
| 해당 없음 | React 19에서 제거된 API(`useFormState`, 인자 없는 `useRef()`, 전역 `JSX`, `forwardRef` 등)와 Next 15의 config·runtime 변경은 이 코드에서 사용하지 않음 |
| 결과 (2026-12-03, 로컬, 브랜치 `next15-upgrade`, 커밋 전) | `tsc`·`next build` 통과(경고 없음). 라우트 212개의 렌더링 방식(○/●/ƒ)이 업그레이드 전과 같음. 239개 경로 응답(상태·리다이렉트·title·canonical·robots·본문 텍스트)이 14.2.35 기준과 같음. 차이는 title 위치와 sitemap 생성 시각뿐. Chromium으로 데스크톱 239개, 모바일 145개 페이지를 열었을 때 hydration 오류 없음. 모바일 메뉴, 문의 폼 입력, 클라이언트 측 이동이 정상. 보안 재현 요청 결과는 Phase 0.5와 같음 |
| `npm audit` | Next 자체 공지 0건. 남은 공지는 Next에 포함된 postcss/nanoid(빌드 단계)와 resend/svix/uuid 같은 간접 의존성 |
| 미확인 | 실제 Stripe 키로 admin 화면 확인(로컬에는 키가 없어 baseline과 같은 500), 실제 견적 결제와 웹훅, Vercel 배포 환경 |
| 배포 전 권장 | 브랜치를 push해 Vercel Preview에서 admin 로그인 → 고객 목록 → 고객 상세를 읽기만 하며 확인. 그다음 `main`에 병합 |

### Phase 1 — Foundation + Core CRM (약 2~3주)

| 항목 | 내용 |
|---|---|
| 우선순위 | ① DB·인증 ② 고객·연락처·Lead ③ 활동·작업 ④ 대시보드(CRM 지표만) |
| 세부 작업 | Supabase dev/prod 프로젝트, Drizzle 설정, 마이그레이션 0001(customers, contacts, customer_contacts, opportunities, activities, tasks, notes, audit_logs, admin_*, settings); 세션 로그인+TOTP+잠금; 관리자 Layout/Sidebar/Header/⌘K 검색; Customers 목록·상세(Overview/Contacts/Activity 탭 동작, 나머지 탭은 빈 상태); Leads Table/Board, 단계 변경, Convert to Customer(트랜잭션); 기본 Tasks(Today/Upcoming/Overdue); `/api/contact` → customer(lead) + opportunity + activity 저장(best-effort); Stripe 고객 "연결" (읽기만) |
| 예상 변경 파일 | `lib/admin/**`(신규), `components/admin/**`(신규), `app/admin/**`(교체), `app/api/contact/route.ts`(저장 추가), `middleware.ts`, `package.json`(drizzle-orm, postgres, zod, drizzle-kit, vitest), `scripts/admin/create-owner.mjs`, `docs/business-manager/*` |
| 의존성 | B.2 인프라 결정, Phase 0.5 |
| 테스트 | Vitest: 상태 전이, Lead 전환(중복 고객 미생성), 검색 정규화(전화 E.164). 통합: 실제 Postgres에 트랜잭션·FK·UNIQUE. E2E(Playwright): 비로그인 차단, 로그인→고객 생성→Lead 전환→활동 기록, 세션 만료, 로그인 잠금. 회귀: 공개 페이지·문의 제출(메일+DB) |
| 완료 기준 | 고객 검색→상세에서 연락처·활동·작업 확인 가능, 문의가 자동으로 Lead 등록, 보안 테스트 통과, 운영 DB에는 테스트 데이터 없음 |
| 위험 | 세션 인증 버그 → Basic Auth를 바깥에 유지한 채 출시 후 제거 |

### Phase 2 — Projects & Services (약 2~3주)

| 항목 | 내용 |
|---|---|
| 우선순위 | ① **도메인 + 갱신 목록**(사이트 중단 위험이 가장 큼) ② 이메일 계정 ③ 계약 ④ 프로젝트 ⑤ 문서 |
| 세부 작업 | websites, domains, domain_renewals, email_accounts, service_catalog(Settings 편집), customer_services, contracts(+items, 버전), projects(+checklist, preview token 연결), documents(private bucket, 60초 서명 URL, 업로드 MIME·크기 제한); Services 탭(All/Domains/Email/Hosting), 갱신 버킷(60/30/14/7/1/만료) |
| 변경 파일 | `lib/admin/db/schema.ts`, `migrations/0002_*`, `app/admin/services/**`, `app/admin/projects/**`, `app/admin/customers/[id]/(tabs)`, `app/api/admin/files/[id]/route.ts`, `lib/previews.ts`(읽기만) |
| 테스트 | 한 고객 여러 도메인·이메일, 갱신일 변경, 갱신 기록 없이는 만료일이 바뀌지 않음, 계약 서명 후 수정 거부·새 버전, 카탈로그 가격 변경 후 계약 금액 유지, 권한 없는 파일 다운로드 401, 서명 URL 만료 |
| 완료 기준 | 모든 실제 도메인·이메일 계정 입력 완료, 90일 내 갱신 목록이 정확 |

### Phase 3 — Billing & Revenue (약 2~3주)

| 항목 | 내용 |
|---|---|
| 세부 작업 | subscriptions/invoices/payments/expenses 테이블; 웹훅 재구성(이벤트 저장·중복 차단·재조회 upsert, 기존 메일 1회 발송, 도메인 갱신 구독 중복 방지); 야간 대사 cron; 백필 스크립트(dry-run); Stripe 고객 대사 화면; 수동 결제 등록·void; 수동 구독 청구 기록 생성(고객 발송과 분리); `quotes` 저장 + 결제 시 기존 인보이스 재사용(중복 인보이스 방지); 비용·배분; 고객별 수익성; 대시보드 매출 지표 |
| 변경 파일 | `app/api/webhooks/stripe/route.ts`, `app/api/quote/[token]/checkout/route.ts`, `app/api/admin/invoices/route.ts`, `lib/admin/stripe/**`, `app/api/cron/**`, `vercel.json`, `app/admin/billing/**` |
| 테스트 | Stripe CLI(test mode)로 이벤트 재생: 정상·실패·재시도 성공·부분 환불·전체 환불·구독 변경/취소·**같은 이벤트 2회**·**순서 뒤바뀜**·잘못된 서명. 수동 결제·부분 결제·void. MRR·Collected·Overdue 계산 단위 테스트(연간 결제 월 환산, 기한 전 미결제는 overdue 아님). 결제 실패가 서비스 상태를 바꾸지 않음. `sk_live_` 감지 시 테스트 중단 가드 |
| 완료 기준 | 이번 달 Collected가 Stripe 대시보드 + 수동 기록 합계와 일치, 백필 재실행 시 행 수 불변 |
| 위험 | 실제 운영 데이터 영향 → 쓰기 API 미사용, 백필 dry-run, 대사 화면에서 사람이 확인 |

### Phase 4 — Integrations & Automation (약 2주)

| 항목 | 내용 |
|---|---|
| 세부 작업 | 일일 cron(알림 생성·dedupe·요약 메일), Notification Center, job_runs 모니터링, ICS 캘린더 피드, Zoho 메일 메타데이터 동기화 + 분류 대기함 + 메일→Lead/Task, (선택) 아웃리치 기록 가져오기 |
| 테스트 | 같은 날 cron 2회 실행 시 알림 중복 없음, cron 실패 기록, Zoho 메일 중복 수집 없음, 미일치 메일은 자동 연결 안 됨 |
| 완료 기준 | 갱신·미납·후속연락을 메일 요약과 대시보드로 놓치지 않음 |

### Phase 5 — 이후 (현재 범위 아님)

고객 포털(기존 `/manage` 매직링크 확장), 직원 계정·역할 화면, Google Calendar 양방향, 등록 업체 API, 월간 리포트.

---

## F. Recommendations

### F.1 더 효율적인 구현

- **Lead를 고객과 별도 엔티티로 만들지 말 것.** 고객 1행 + 영업 기회(opportunity) N행이면 전환 시 복사가 필요 없고 기존 고객의 추가 의뢰도 같은 구조.
- **Gmail 대신 Zoho Mail**, 본문이 아닌 메타데이터만.
- **Google Calendar OAuth 대신 ICS 구독 피드**부터. 하루 만에 끝나고 토큰 관리가 없음.
- **견적을 DB에 저장**하면 영업 파이프라인의 "Proposal Sent" 단계가 자동 기록되고 중복 인보이스도 막힘.
- **문의 폼을 DB에 저장**하는 것만으로 Lead 수집이 자동화됨.

### F.2 현재 규모에서 불필요 (나중에)

역할 관리 화면, Kanban 드래그앤드롭, Calendar 월간 뷰(목록 뷰로 충분), Google Calendar 양방향, 등록 업체 API, 별도 refunds·time_entries 테이블, 고객 포털, 복잡한 대시보드 차트(월별 막대 1개로 충분).

### F.3 통합할 수 있는 기능

- 유지보수 요청 = `tasks.is_request=true` (별도 티켓 시스템 없음)
- Hosting = websites + customer_services
- 환불 = payments
- Lead Details와 Customer Details는 같은 상세 레이아웃(탭 구성만 다름)

### F.4 데이터 구조 개선점

- 프로모션 요금제를 Stripe `price_data`로 청구하므로 **계약(contract) 기록이 요금의 유일한 근거** → Phase 2 계약 입력이 수익성 계산의 전제
- 프로모션 계약은 12개월 약정 → **2027년 말에 일괄 만료**. 계약 종료 90일 전 알림과 갱신 가격 정책을 미리 정해 두기
- 이메일 계정 $30/년 × 수량이 Stripe 구독 수량으로만 존재 → 실제 메일박스 목록(`email_accounts`)과 대조하는 대사 표시 추천
- 전화번호는 E.164로 정규화 저장(검색 정확도)

### F.5 보안상 위험한 요구사항과 대안

| 요구 | 위험 | 대안 |
|---|---|---|
| 외부 서비스 "계정 정보" 저장 | 비밀번호 유출 | 계정 ID·관리 URL만 저장, 비밀번호는 비밀번호 관리자(1Password/Bitwarden)에 두고 항목 이름만 기록 |
| 이메일 자동 수집 | 개인·타 사업 메일 수집 | 업무 계정·지정 폴더만, 메타데이터만, 읽기 전용 토큰 |
| 캘린더 연동 | 캘린더 공유 시 고객 정보 노출 | 이벤트에 약칭만, 연락처·금액 제외 |
| 문서 다운로드 | 공개 URL 유출 | 권한 확인 후 60초 서명 URL, 버킷 비공개 |
| "관리자 URL 비공개" | 접근 통제 아님 | 세션+MFA+서버측 검사, noindex는 보조 |

### F.6 결정이 필요한 질문

1. **Stripe 계정**: `.env.clone.local`에 OLD/NEW 키가 있습니다. 운영 중인 계정은 어느 쪽이며, 기존 계정에 남은 구독이 있습니까? (있다면 두 계정을 함께 미러링)
2. **인프라**: Supabase(권장) vs Neon + Vercel Blob. Vercel 플랜(Hobby/Pro)은?
3. **Phase 0.5 핫픽스**를 먼저 진행하고 배포해도 되겠습니까?
4. 현재 실제 계약 고객 수와 결제 방식 분포(Stripe vs Zelle 등)는? → 수동 결제 기능의 우선순위 결정
5. 아웃리치 기록(약 2,000곳)을 시스템에 넣을까요, 로컬에 둘까요?
6. 캘린더는 Google, Zoho, Apple 중 무엇을 쓰십니까?

### F.7 사업 운영에 도움이 될 추가 기능

- **계약 금액 ≠ 실제 청구 금액 경고** (프로모션 할인 누락·과다 청구 발견)
- **연락 공백 경고**: 진행 중 Lead 중 14일 이상 연락 없음
- **프로모션 만료 대응 목록**: 12/31 이후 문의는 정가, 약정 종료 예정 고객 목록
- **월초 요약 메일**: 지난달 Collected·MRR 변화·신규/이탈 고객
- **사이트 상태 점검**: 아웃리치 파이프라인의 `2_sites.py` 로직을 재사용해 고객 사이트·SSL 만료를 매일 확인 → 고객보다 먼저 장애 발견
