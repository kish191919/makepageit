import Link from "next/link";
import { site } from "@/lib/site";

// Proposal (구성안) for 김요한공인회계사 — the page the email link opens first.
// Mirrors the Claude Docs proposal (first written 2026-12-02, updated 2026-12-03 to match the mockup).

const homeSections = [
  { t: "상단 메뉴", d: "로고, 메뉴, 한국어/English 전환, 누르면 바로 걸리는 전화번호, 고객 자료 업로드 링크" },
  { t: "첫 화면", d: "화면을 꽉 채우는 회계사 업무 동영상과 한 줄 메시지, [무료 상담 예약] · [서비스 보기] 버튼" },
  { t: "신뢰 근거", d: "경력 연수, 신고 건수, 장기 고객 수, IRS 대응 건수를 큰 숫자로, 그 아래 협회 회원·IRS 자격 배지" },
  { t: "사무실 소개", d: "개업 연도(Since 2010)와 짧은 소개, 회계사 소개 페이지 연결" },
  { t: "주요 업무", d: "개인 세금, 사업자 세금, 세무 감사 대응, 한국 관련 세무 4개 카드" },
  { t: "고객 후기", d: "별점과 날짜가 붙은 고객 후기 3개" },
  { t: "함께 시작하세요", d: "핵심 메시지 반복, 상담 예약 · 전화 버튼, 주소 · 연락처 · 영업시간" },
];

const pages = [
  { t: "홈", d: "위 7개 구역" },
  { t: "회계사 소개", d: "인사말, 학력·자격·경력, 경력 연표, 협회 회원, 한인 사회 활동, 고객 후기, 상담 4단계, 사무실 사진" },
  { t: "서비스", d: "6개 서비스별 대상, 하는 일, 준비 서류, 주요 업종" },
  { t: "세금 정보", d: "마감일 달력, 개인 · 사업자 · 한국 관련 세무 주제별 자료, 자주 묻는 질문, 세무 칼럼" },
  { t: "상담 예약·오시는 길", d: "온라인 예약(구글 캘린더 연동), 신청서, 지도" },
];

const plans: { f: string; basic: boolean | string; premium: boolean | string }[] = [
  { f: "지금 시안의 5개 페이지 + 고객 자료 업로드 화면", basic: true, premium: true },
  { f: "상담 신청서 → 이메일로 바로 수신", basic: true, premium: true },
  { f: "휴대폰 화면 최적화, 누르면 걸리는 전화번호", basic: true, premium: true },
  { f: "구글 검색·AI 검색 기본 설정", basic: true, premium: true },
  { f: "도메인·호스팅·SSL 보안인증서", basic: true, premium: true },
  { f: "월 유지보수 (글·사진 수정, 마감일 안내 업데이트)", basic: true, premium: true },
  { f: "온라인 상담 예약 (구글 캘린더 연동)", basic: "Calendly 연결 (Calendly 로고 표시)", premium: "로고 없는 예약 화면" },
  {
    f: "고객 자료 받기",
    basic: "사용 중인 파일 공유 서비스로 연결",
    premium: "홈페이지 안에 직접 구축 (고객 로그인, 회계사 전용 자료 확인 화면)",
  },
];

const materials = [
  "주력 서비스 목록과 특히 강조하고 싶은 업무",
  "회계사님 약력 (학력, CPA 자격 취득 연도·주, 경력)과 개업 연도",
  "경력 숫자: 연간 신고 건수, 장기 고객 수, IRS·FTB 대응 건수 (대략적인 수치면 충분합니다)",
  "협회 회원 여부 (AICPA, CalCPA, KASCPA 등)와 칼럼·세미나 같은 활동",
  "프로필 사진 1장과 사무실 사진 2~3장",
  "로고 (없으시면 간단한 글자 로고로 만들어 드립니다)",
  "영업시간과 주차 안내, 첫 상담 비용 정책",
  "구글 비즈니스 프로필 링크 (있으시면)",
  "원하시는 도메인 주소 (예: yohankimcpa.com — 사용 가능 여부는 확인해 드립니다)",
];

function Cell({ v }: { v: boolean | string }) {
  if (typeof v === "string") return <span className="font-semibold text-[#0f2742]">{v}</span>;
  return v ? <span className="font-bold text-emerald-600">포함</span> : <span className="text-slate-300">—</span>;
}

function H2({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 text-xl font-bold text-[#0f2742] sm:text-2xl">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0f2742] text-sm text-white">{n}</span>
      {children}
    </h2>
  );
}

export default function YohanKimCpaProposal({ token, greet }: { token: string; greet: string }) {
  const siteHref = `/preview/${token}/site`;

  return (
    <div className="bg-slate-50 pb-20 text-[#1b2430]">
      {/* Cover */}
      <section className="bg-[#0f2742] text-white">
        <div className="mx-auto max-w-3xl px-5 py-14 sm:py-20">
          <div className="text-xs font-semibold tracking-[0.2em] text-[#e2b56b]">HOMEPAGE PROPOSAL</div>
          <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">김요한공인회계사 홈페이지 구성안</h1>
          <p className="mt-5 text-lg leading-relaxed text-slate-300">
            안녕하세요, {greet}. 요청하신 홈페이지 구성안과 대략적인 시안을 함께 보내드립니다. 시안은 휴대폰에서도 바로 눌러 보실 수 있습니다.
          </p>
          <Link
            href={siteHref}
            className="mt-8 inline-block rounded-full bg-[#c8913a] px-7 py-4 text-base font-semibold text-white hover:bg-[#b27f2f]"
          >
            홈페이지 시안 보기 →
          </Link>
          <p className="mt-3 text-sm text-slate-400">시안의 사진·경력·수치·후기는 예시이며, 회계사님 자료로 바꿔 드립니다.</p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-12 px-5 pt-12">
        <section>
          <H2 n={1}>목표</H2>
          <p className="mt-4 text-[17px] leading-relaxed text-slate-700">
            구글에서 사무실을 찾은 분이 회계사님을 믿고 바로 상담을 신청하게 만드는 것이 목표입니다. 핵심 메시지는{" "}
            <b className="text-[#0f2742]">&ldquo;담당자가 바뀌지 않습니다. 16년 경력 공인회계사가 처음부터 끝까지 직접 맡습니다&rdquo;</b>입니다. 한국어와 영어 두 언어로 만들고, 모든 화면에서 전화 한 번이나 상담 신청
            한 번으로 연락이 닿게 합니다.
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
            LA 한인 회계사 홈페이지들을 살펴보니 대부분 회사 소개와 서비스 목록 수준이었습니다. 경력 숫자와 연표, 고객 후기, 온라인 상담 예약, 한국 관련 세무 자료, 고객 자료 업로드를
            갖추면 눈에 띄게 차별화됩니다.
          </p>
        </section>

        <section>
          <H2 n={2}>페이지 구성</H2>
          <div className="mt-5 grid gap-3 sm:grid-cols-5">
            {pages.map((p, i) => (
              <div key={p.t} className={`rounded-xl border bg-white p-4 ${i === 4 ? "border-[#c8913a]" : "border-slate-200"}`}>
                <div className="font-semibold text-[#0f2742]">{p.t}</div>
                <div className="mt-1 text-sm text-slate-600">{p.d}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-slate-500">
            여기에 <b className="text-slate-700">고객 자료 업로드</b> 화면(보안 링크 안내, 서류 올리기, 준비 서류 목록)이 함께 들어갑니다. 어느 페이지에서든 상담 예약으로 바로 넘어갈 수 있게 연결합니다.
          </p>
        </section>

        <section>
          <H2 n={3}>메인 페이지 구성</H2>
          <ol className="mt-5 space-y-2">
            {homeSections.map((s, i) => (
              <li key={s.t} className="flex gap-4 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
                <span className="w-5 shrink-0 font-bold text-[#c8913a]">{i + 1}</span>
                <span>
                  <b className="text-[#0f2742]">{s.t}</b>
                  <span className="text-slate-600"> — {s.d}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-slate-500">휴대폰에서는 화면 하단에 [전화] · [상담 신청] 버튼을 항상 띄워 둡니다.</p>
        </section>

        <section>
          <H2 n={4}>플랜</H2>
          <p className="mt-4 text-[17px] leading-relaxed text-slate-700">
            두 플랜 모두 지금 보신 시안 그대로 진행합니다. 차이는 <b className="text-[#0f2742]">고객 자료를 받는 방식</b>과 <b className="text-[#0f2742]">예약 화면</b> 두 가지입니다.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="font-bold text-[#0f2742]">베이직 · 월 $70</div>
              <ul className="mt-3 space-y-2 text-[15px] leading-relaxed text-slate-700">
                <li>
                  · <b>고객 자료:</b> ShareFile, SmartVault, TaxDome 같은 회계 사무소용 파일 공유 서비스에 연결합니다. 고객이 올린 자료는 그 서비스에 암호화되어 보관되고, 회계사님은 새 자료
                  알림 메일을 받고 그 서비스의 관리 화면에서 확인·다운로드하십니다.
                </li>
                <li>
                  · <b>상담 예약:</b> Calendly로 연결합니다. 예약 화면에 Calendly 로고가 보입니다.
                </li>
              </ul>
              <p className="mt-3 text-sm text-slate-500">파일 공유 서비스는 회계사님 명의로 가입하시고, 이용료는 해당 서비스에 직접 내십니다.</p>
            </div>
            <div className="rounded-xl border border-[#c8913a] bg-white p-5">
              <div className="font-bold text-[#0f2742]">프리미엄 · 월 $120</div>
              <ul className="mt-3 space-y-2 text-[15px] leading-relaxed text-slate-700">
                <li>
                  · <b>고객 자료:</b> 사용 중인 파일 공유 서비스가 없으시면 홈페이지 안에 자료 보관 공간(데이터베이스)을 직접 만들어 드립니다. 고객은 로그인 후 자료를 올리고, 회계사님은
                  전용 관리 화면에서 고객별로 확인·다운로드하시며 새 자료가 올라오면 알림 메일을 받습니다.
                </li>
                <li>
                  · <b>상담 예약:</b> Calendly 로고 없이 홈페이지 디자인에 맞춘 예약 화면으로 만듭니다.
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm sm:text-[15px]">
              <thead className="bg-slate-100 text-[#0f2742]">
                <tr>
                  <th className="px-4 py-3 font-semibold">기능</th>
                  <th className="px-3 py-3 text-center font-semibold">베이직 $70</th>
                  <th className="px-3 py-3 text-center font-semibold">프리미엄 $120</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {plans.map((r) => (
                  <tr key={r.f}>
                    <td className="px-4 py-3 text-slate-700">{r.f}</td>
                    <td className="px-3 py-3 text-center">
                      <Cell v={r.basic} />
                    </td>
                    <td className="px-3 py-3 text-center">
                      <Cell v={r.premium} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-slate-500">
            두 플랜 모두 제작비 $0, 12개월 약정입니다. 2026년 12월 31일까지 신청하시면 프로모션이 끝난 뒤에도 같은 월 요금이 유지됩니다.
          </p>
        </section>

        <section>
          <H2 n={5}>준비해 주실 자료</H2>
          <ul className="mt-5 space-y-2">
            {materials.map((m) => (
              <li key={m} className="flex gap-3 text-[15px] text-slate-700">
                <span className="mt-0.5 inline-block h-5 w-5 shrink-0 rounded border-2 border-[#0f2742]/30" aria-hidden />
                {m}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[15px] text-slate-700">
            자료를 받으면 첫 시안은 1주 안에 보여 드리고, 프리미엄 기준 3~4주(베이직은 약 2주) 안에 오픈합니다.
          </p>
        </section>

        <section className="rounded-2xl bg-[#0f2742] px-6 py-10 text-center text-white">
          <h2 className="text-2xl font-bold">시안을 먼저 눌러 보세요</h2>
          <p className="mt-2 text-slate-300">고치고 싶은 부분은 이 메일에 답장으로 알려 주시면 반영해 드립니다.</p>
          <Link href={siteHref} className="mt-6 inline-block rounded-full bg-[#c8913a] px-7 py-4 font-semibold text-white hover:bg-[#b27f2f]">
            홈페이지 시안 보기 →
          </Link>
          <div className="mt-8 text-sm text-slate-400">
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
