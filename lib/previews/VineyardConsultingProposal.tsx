import Link from "next/link";
import { site } from "@/lib/site";

// Proposal (구성안) for VINEYARD CONSULTING SERVICE, INC. (상담전문가 Paul Lee), prepared 2026-12-19.
// Built from the client's two newspaper flyers; the open questions below are the places where the flyers
// disagree or where the site needs information the flyers don't have. Kept short: the client prefers little
// text, so supporting detail (reference sites, the home page section list) sits behind <details> toggles.

const INK = "#0e2a22";
const GOLD = "#d4a53a";

const pages = [
  { t: "홈", d: "첫 화면 · 30초 융자 찾기 · 프로그램 · 후기" },
  { t: "융자 프로그램", d: "프로그램별 조건 · 은행 비교표" },
  { t: "Cannabis 융자", d: "Dispensary 업계 전용 안내" },
  { t: "회사 소개", d: "인사말 · 시편 33:12 · 회사 정보" },
  { t: "상담 신청", d: "큰 전화번호 · 3단계 신청서" },
  { t: "블로그", d: "융자 소식 · 상담 사례 글" },
];

const homeSections = [
  { t: "첫 화면", d: "“세금보고·크레딧 문제로 은행에서 거절당하셨나요?”, 큰 전화 버튼, 30초 융자 찾기" },
  { t: "신뢰 숫자", d: "Since 1997 · $1만 – $2천만 · 이틀 가승인 · 미 전 지역" },
  { t: "이런 분께", d: "은행 거절 사유 6가지 → 맞는 프로그램으로 연결" },
  { t: "융자 프로그램", d: "카드 4개 (주요 조건 · O.A.C) + Cannabis 배너" },
  { t: "진행 절차", d: "전화 상담 → 서류 → 금융기관 연결 → 승인·펀딩" },
  { t: "대표 소개", d: "Paul Lee 대표님 사진과 “1997년부터 정직하게”" },
  { t: "취급 업종 · 고객 후기", d: "한인 업종 사진, 후기 3개" },
  { t: "자주 묻는 질문", d: "6개, 눌러야 답이 펼쳐집니다" },
  { t: "마무리", d: "전단 손글씨 P.S. “일차적으로 전화 주시면…”" },
];

const questions = [
  { t: "금리", d: "전단마다 다릅니다: 연 6.75% vs 5.7% (크레딧라인 5.5%). 시안은 6.75%로 넣었습니다." },
  { t: "단기론", d: "“부동산 에퀴티 · 7일 펀딩” vs “집 에퀴티 · 3–4일 펀딩 · Private Loan”. 어느 쪽이 맞나요?" },
  { t: "라이선스 번호", d: "캘리포니아 융자 중개 광고에는 보통 CFL 라이선스 번호를 적어야 합니다. 번호(또는 NMLS)를 알려 주세요." },
  { t: "회사 성격 문구", d: "맨 아래 “대출기관이 아닌 융자 컨설팅 회사” 문구가 맞는지 확인 부탁드립니다." },
  { t: "공개할 정보", d: "사무실 주소, 상담 시간, 상담 비용 여부" },
];

const included = [
  "5개 페이지 (한국어 · English)",
  "블로그 글 게시 기능 (글 저장용 데이터베이스 포함)",
  "30초 융자 찾기 · 상담 신청서 → 대표님 이메일로 수신",
  "휴대폰 최적화 · 하단 [전화 상담] 버튼",
  "구글 · AI 검색 기본 설정",
  "도메인 · 호스팅 · SSL 보안인증서",
  "월 유지보수 (금리·조건·후기 수정)",
];

const materials = [
  "대표님 프로필 사진 1장",
  "위 ‘확인이 필요한 내용’에 대한 답",
  "실제 고객 후기 2~3개 (업종·지역만)",
  "로고 (없으면 시안 로고를 다듬어 드립니다)",
  "원하시는 도메인 (예: vineyardconsulting.com)",
  "도메인 이메일 사용 여부 (예: paul@회사도메인.com)",
];

function H2({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 text-xl font-bold sm:text-2xl" style={{ color: INK }}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm text-white" style={{ background: INK }}>
        {n}
      </span>
      {children}
    </h2>
  );
}

// Closed-by-default extra detail, same "+" toggle as the mockup.
function More({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <details className="group mt-4">
      <summary className="inline-flex cursor-pointer list-none items-center gap-2 text-[15px] font-semibold [&::-webkit-details-marker]:hidden" style={{ color: INK }}>
        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 leading-none transition group-open:rotate-45" aria-hidden>
          +
        </span>
        {label}
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

export default function VineyardConsultingProposal({ token, greet }: { token: string; greet: string }) {
  const siteHref = `/preview/${token}/site`;

  return (
    <div className="break-keep bg-slate-50 pb-20 text-[#1b2430]">
      {/* Cover */}
      <section style={{ background: INK }} className="text-white">
        <div className="mx-auto max-w-3xl px-5 py-14 sm:py-20">
          <div className="text-xs font-semibold tracking-[0.2em]" style={{ color: GOLD }}>
            HOMEPAGE PROPOSAL
          </div>
          <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">Vineyard Consulting 홈페이지 구성안</h1>
          <p className="mt-5 text-lg leading-relaxed text-white/75">안녕하세요, {greet}. 보내 주신 전단으로 홈페이지 시안을 만들었습니다.</p>
          <Link
            href={siteHref}
            className="mt-8 inline-block rounded-full px-7 py-4 text-base font-bold transition hover:brightness-105"
            style={{ background: GOLD, color: INK }}
          >
            홈페이지 시안 보기 →
          </Link>
          <p className="mt-3 text-sm text-white/55">사진·인사말·후기는 예시입니다.</p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-12 px-5 pt-12">
        <section>
          <H2 n={1}>목표</H2>
          <p className="mt-4 text-[17px] leading-relaxed text-slate-700">
            은행에서 거절당한 사장님이 홈페이지를 보고 <b style={{ color: INK }}>바로 전화하게 만드는 것</b>입니다. 어느 화면에서든 전화번호를 한 번에 누를 수
            있습니다.
          </p>
          <More label="참고한 홈페이지">
            <p className="text-[15px] leading-relaxed text-slate-600">
              미국의 큰 사업자 융자 회사(Crestmont Capital, Lendio, United Capital Source 등) 구성을 참고했습니다. 한인 융자 컨설팅 중에는 이런 수준의 홈페이지가 거의
              없습니다.
            </p>
          </More>
        </section>

        <section>
          <H2 n={2}>페이지 구성</H2>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {pages.map((p) => (
              <div key={p.t} className="rounded-xl border bg-white p-4" style={{ borderColor: p.t === "상담 신청" ? GOLD : "#e2e8f0" }}>
                <div className="font-semibold" style={{ color: INK }}>
                  {p.t}
                </div>
                <div className="mt-1 text-sm text-slate-600">{p.d}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-slate-500">글은 짧게 쓰고, 부가 설명은 &lsquo;자세히 보기&rsquo;를 누르면 펼쳐지게 했습니다.</p>
          <More label="메인 페이지 9개 구역 보기">
            <ol className="space-y-2">
              {homeSections.map((s, i) => (
                <li key={s.t} className="flex gap-4 rounded-xl border border-slate-200 bg-white px-5 py-3">
                  <span className="w-5 shrink-0 font-bold" style={{ color: GOLD }}>
                    {i + 1}
                  </span>
                  <span>
                    <b style={{ color: INK }}>{s.t}</b>
                    <span className="text-slate-600"> — {s.d}</span>
                  </span>
                </li>
              ))}
            </ol>
          </More>
        </section>

        <section>
          <H2 n={3}>확인이 필요한 내용</H2>
          <ul className="mt-5 space-y-3">
            {questions.map((q) => (
              <li key={q.t} className="rounded-xl border border-slate-200 bg-white px-5 py-4">
                <div className="font-semibold" style={{ color: INK }}>
                  {q.t}
                </div>
                <div className="mt-1 text-[15px] leading-relaxed text-slate-600">{q.d}</div>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <H2 n={4}>요금</H2>
          <div className="mt-5 rounded-xl border bg-white p-6" style={{ borderColor: GOLD }}>
            <div className="text-2xl font-bold" style={{ color: INK }}>
              월 $85 <span className="text-base font-semibold text-slate-500">· 맞춤 견적 · 제작비 $0</span>
            </div>
            <ul className="mt-4 space-y-2.5">
              {included.map((x) => (
                <li key={x} className="flex gap-3 text-[15px] text-slate-700">
                  <span className="font-bold text-emerald-600">✓</span>
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-3 text-[15px] leading-relaxed text-slate-600">블로그 기능과 데이터베이스 사용 비용까지 모두 포함한 금액이며, 따로 드는 비용은 없습니다.</p>
          <p className="mt-1 text-sm text-slate-500">12개월 약정 · 2026년 12월 31일까지 신청하시면 같은 요금이 계속 유지됩니다.</p>
        </section>

        <section>
          <H2 n={5}>준비해 주실 자료</H2>
          <ul className="mt-5 space-y-2">
            {materials.map((m) => (
              <li key={m} className="flex gap-3 text-[15px] text-slate-700">
                <span className="mt-0.5 inline-block h-5 w-5 shrink-0 rounded border-2" style={{ borderColor: "rgba(14,42,34,.3)" }} aria-hidden />
                {m}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[15px] text-slate-700">자료를 받으면 1주 안에 수정 시안, 약 2주 안에 오픈합니다.</p>
        </section>

        <section className="rounded-2xl px-6 py-10 text-center text-white" style={{ background: INK }}>
          <h2 className="text-2xl font-bold">시안을 먼저 눌러 보세요</h2>
          <p className="mt-2 text-white/70">고칠 부분은 답장으로 알려 주세요.</p>
          <Link href={siteHref} className="mt-6 inline-block rounded-full px-7 py-4 font-bold" style={{ background: GOLD, color: INK }}>
            홈페이지 시안 보기 →
          </Link>
          <div className="mt-8 text-sm text-white/55">
            Danny Ki · {site.nameKo} ·{" "}
            <a href={`mailto:${site.email}`} className="underline">
              {site.email}
            </a>{" "}
            · <a href={`tel:${site.phoneIntl}`}>{site.phone}</a>
          </div>
        </section>
      </div>
    </div>
  );
}
