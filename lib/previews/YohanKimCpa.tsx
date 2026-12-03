"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useMobileNav } from "@/lib/useMobileNav";
import { MenuIcon } from "@/components/MenuIcon";

// Mockup for 김요한공인회계사 (YOHAN KIM, C.P.A.), Los Angeles.
// Name, address, phone and email come from the public business directory listing.
// Everything else (bio, years, reviews, service list) is placeholder copy, marked as such.

type Lang = "ko" | "en";
type Page = "home" | "about" | "services" | "tax" | "contact";

const PHONE = "(213) 900-1056";
const PHONE_HREF = "tel:+12139001056";
const EMAIL = "yohan.kim.cpa@outlook.com";
const ADDRESS = "4221 Wilshire Blvd #460-3, Los Angeles, CA 90010";
const MAP_SRC = `https://maps.google.com/maps?q=${encodeURIComponent(ADDRESS)}&output=embed`;

const copy = {
  ko: {
    brand: "김요한 공인회계사",
    brandSub: "YOHAN KIM, C.P.A.",
    nav: { home: "홈", about: "회계사 소개", services: "서비스", tax: "세금 정보", contact: "상담 예약·오시는 길" },
    callCta: "전화하기",
    bookCta: "무료 상담 신청",
    sample: "예시",
    hero: {
      eyebrow: "LA 코리아타운 · 윌셔",
      title: ["한국어로 편하게,", "공인회계사가 직접 상담합니다."],
      body: "개인 세금 보고부터 사업자 세무·회계까지, 처음 상담부터 신고 마무리까지 회계사가 직접 챙깁니다.",
    },
    trust: [
      { v: "CPA", l: "공인회계사 직접 상담" },
      { v: "한·영", l: "한국어·영어 상담" },
      { v: "00년+", l: "실무 경력 (예시)" },
      { v: "1:1", l: "담당자 변경 없는 상담" },
    ],
    servicesTitle: "이런 일을 도와드립니다",
    servicesMore: "서비스 자세히 보기 →",
    services: [
      { t: "개인 세금 보고", d: "W-2 직장인, 1099 프리랜서, 은퇴자의 연방·캘리포니아 소득세 신고" },
      { t: "사업자 세금 보고", d: "개인사업자·LLC·S-Corp·법인의 세금 신고와 절세 계획" },
      { t: "장부·급여 관리", d: "매달 장부 정리, 급여(Payroll) 처리, 판매세 신고" },
      { t: "법인 설립·유지", d: "LLC·법인 설립, 연례 보고, 사업 형태 선택 상담" },
      { t: "세무 감사 대응", d: "IRS·캘리포니아 FTB 통지서 확인과 감사 대응" },
      { t: "한국 관련 신고", d: "해외금융계좌(FBAR) 신고, 한국 소득·재산 관련 미국 세무" },
    ],
    greeting: {
      eyebrow: "회계사 인사말",
      title: "세금 문제, 혼자 고민하지 마세요.",
      body: "이 자리에는 회계사님의 인사말이 들어갑니다. 어떤 고객을 주로 돕는지, 상담할 때 무엇을 중요하게 생각하는지를 2~3문장으로 담습니다.",
      more: "회계사 소개 보기 →",
      photo: "회계사님 사진 자리",
    },
    reviewsTitle: "고객 후기",
    reviewsNote: "예시 후기입니다. 실제 구글 리뷰나 고객 후기로 교체됩니다.",
    reviews: [
      { q: "영어로 설명 듣기 어려웠던 세금 문제를 한국어로 차근차근 설명해 주셔서 안심이 됐어요.", a: "개인 고객 (예시)" },
      { q: "가게 장부와 급여를 맡기고 나서 매달 신경 쓸 일이 확 줄었습니다.", a: "식당 운영 (예시)" },
      { q: "IRS 통지서를 받고 막막했는데 빠르게 정리해 주셨어요.", a: "자영업 (예시)" },
    ],
    deadlinesTitle: "다가오는 세금 마감일",
    deadlinesMore: "전체 마감일 달력 보기 →",
    finalCta: { title: "첫 상담은 무료입니다.", body: "전화나 온라인으로 편하신 시간에 상담을 신청하세요." },
    about: {
      title: "회계사 소개",
      lead: "처음 상담부터 신고 마무리까지, 회계사가 직접 담당합니다.",
      body: "이 페이지에는 회계사님의 인사말과 상담 원칙이 들어갑니다. 한인 고객이 회계사를 고를 때 가장 궁금해하는 '누가, 어떻게 내 일을 맡는지'를 사진과 함께 보여 드립니다.",
      credTitle: "학력·자격·경력",
      creds: ["공인회계사 (CPA)", "학력 — 회계사님 자료로 채웁니다", "경력 — 회계사님 자료로 채웁니다", "사용 언어 — 한국어, 영어"],
      principlesTitle: "상담 원칙 (예시)",
      principles: [
        { t: "직접 상담", d: "회계사가 처음부터 끝까지 직접 담당합니다." },
        { t: "쉬운 설명", d: "세법 용어 대신 이해하기 쉬운 말로 설명합니다." },
        { t: "미리 준비", d: "마감일 전에 필요한 서류와 일정을 먼저 안내합니다." },
      ],
      officePhoto: "사무실 사진 자리",
    },
    servicesPage: {
      title: "서비스",
      lead: "서비스별로 누구를 위한 것인지, 어떤 일을 하는지, 무엇을 준비하시면 되는지 정리했습니다.",
      who: "이런 분께",
      prep: "준비 서류",
      ask: "이 서비스 상담 신청",
      details: [
        { who: "직장인, 프리랜서, 은퇴자", prep: "W-2 / 1099, 전년도 신고서, 공제 영수증" },
        { who: "개인사업자, LLC, S-Corp, 법인", prep: "손익 자료, 은행 명세서, 급여 기록" },
        { who: "매달 장부와 급여가 필요한 가게·사무실", prep: "은행·카드 명세서, 직원 정보" },
        { who: "사업을 새로 시작하거나 형태를 바꾸는 분", prep: "사업 계획, 주주·멤버 정보" },
        { who: "IRS·FTB 통지서를 받으신 분", prep: "받은 통지서, 해당 연도 신고서" },
        { who: "한국에 계좌·소득·재산이 있는 분", prep: "한국 계좌 잔액 자료, 한국 소득 자료" },
      ],
    },
    tax: {
      title: "세금 정보",
      lead: "2027년 신고 시즌 주요 마감일과 준비 서류입니다.",
      note: "일반적인 연방 마감일 기준입니다. 개인 상황에 따라 달라질 수 있으니 상담으로 확인하세요.",
      checklistTitle: "개인 세금 보고 준비 서류",
      checklist: ["신분증과 SSN / ITIN", "W-2, 1099 소득 자료", "전년도 세금 신고서", "모기지 이자(1098)·재산세 자료", "학자금·의료비·기부금 영수증", "해외 계좌가 있으면 연중 최고 잔액"],
      faqTitle: "자주 묻는 질문",
      faq: [
        { q: "상담 비용이 있나요?", a: "첫 상담은 무료입니다. (회계사님 정책에 맞춰 수정)" },
        { q: "방문하지 않고도 진행할 수 있나요?", a: "전화·이메일로 서류를 받아 진행할 수 있습니다. (예시)" },
        { q: "마감일을 넘기면 어떻게 되나요?", a: "가산세가 붙을 수 있어, 늦었더라도 빨리 상담하시는 것이 좋습니다." },
      ],
    },
    contact: {
      title: "상담 예약·오시는 길",
      lead: "편하신 시간을 골라 상담을 예약하시거나, 신청서를 남겨 주세요.",
      bookTitle: "온라인 상담 예약",
      bookNote: "실제 홈페이지에서는 회계사님 구글 캘린더와 연결되어 예약이 바로 잡힙니다.",
      days: ["월", "화", "수", "목", "금"],
      times: ["10:00", "11:00", "13:30", "15:00", "16:30"],
      pick: "날짜와 시간을 고르세요",
      picked: (d: string, t: string) => `${d}요일 ${t} 상담을 선택하셨습니다. (시안이라 실제 예약은 되지 않습니다)`,
      formTitle: "상담 신청서",
      name: "성함",
      phone: "연락처",
      topic: "상담 분야",
      message: "문의 내용",
      submit: "상담 신청하기",
      sent: "시안에서는 전송되지 않습니다. 실제 홈페이지에서는 회계사님 이메일로 바로 전달됩니다.",
      infoTitle: "오시는 길",
      hours: "영업시간 — 회계사님 자료로 채웁니다",
      parking: "주차 안내 — 회계사님 자료로 채웁니다",
    },
    footer: "© 2027 김요한 공인회계사. 이 페이지는 시안입니다.",
  },
  en: {
    brand: "Yohan Kim, CPA",
    brandSub: "CERTIFIED PUBLIC ACCOUNTANT",
    nav: { home: "Home", about: "About", services: "Services", tax: "Tax Info", contact: "Book & Visit" },
    callCta: "Call",
    bookCta: "Free Consultation",
    sample: "Sample",
    hero: {
      eyebrow: "WILSHIRE · LOS ANGELES",
      title: ["Talk to your CPA,", "in English or Korean."],
      body: "From personal tax returns to small-business tax and accounting, your CPA handles your case personally — from the first call to the final filing.",
    },
    trust: [
      { v: "CPA", l: "Work directly with a CPA" },
      { v: "EN·KO", l: "English & Korean" },
      { v: "00+ yrs", l: "Experience (sample)" },
      { v: "1:1", l: "One point of contact" },
    ],
    servicesTitle: "How we can help",
    servicesMore: "See all services →",
    services: [
      { t: "Individual Tax", d: "Federal and California returns for W-2 employees, 1099 contractors and retirees" },
      { t: "Business Tax", d: "Returns and tax planning for sole proprietors, LLCs, S-Corps and corporations" },
      { t: "Bookkeeping & Payroll", d: "Monthly bookkeeping, payroll processing and sales tax filings" },
      { t: "Business Formation", d: "LLC and corporation setup, annual filings, choosing an entity" },
      { t: "IRS & FTB Notices", d: "Reviewing notices and representing you in audits" },
      { t: "Korea-Related Filings", d: "FBAR and U.S. tax on income or assets held in Korea" },
    ],
    greeting: {
      eyebrow: "A NOTE FROM YOUR CPA",
      title: "You don't have to figure out taxes alone.",
      body: "Your own welcome message goes here: who you usually help and what matters to you when you work with a client, in two or three sentences.",
      more: "About Yohan Kim →",
      photo: "Your photo here",
    },
    reviewsTitle: "What clients say",
    reviewsNote: "Sample reviews. These will be replaced with your real Google reviews.",
    reviews: [
      { q: "He explained my tax situation patiently and clearly. I finally understood what I was signing.", a: "Individual client (sample)" },
      { q: "Handing over our books and payroll took a monthly headache off my plate.", a: "Restaurant owner (sample)" },
      { q: "I panicked when an IRS letter arrived. It was sorted out quickly.", a: "Self-employed (sample)" },
    ],
    deadlinesTitle: "Upcoming tax deadlines",
    deadlinesMore: "See the full calendar →",
    finalCta: { title: "Your first consultation is free.", body: "Call us or book online at a time that works for you." },
    about: {
      title: "About",
      lead: "Your CPA handles your case personally, start to finish.",
      body: "This page holds your welcome message and how you work with clients — with a real photo, so visitors know exactly who will take care of them.",
      credTitle: "Education, license & experience",
      creds: ["Certified Public Accountant (CPA)", "Education — to be filled in", "Experience — to be filled in", "Languages — English, Korean"],
      principlesTitle: "How we work (sample)",
      principles: [
        { t: "Personal service", d: "Your CPA handles your case from start to finish." },
        { t: "Plain language", d: "We explain things clearly, without the jargon." },
        { t: "Ahead of deadlines", d: "We tell you what's needed well before it's due." },
      ],
      officePhoto: "Office photo here",
    },
    servicesPage: {
      title: "Services",
      lead: "Who each service is for, and what to bring.",
      who: "Best for",
      prep: "What to bring",
      ask: "Ask about this service",
      details: [
        { who: "Employees, contractors, retirees", prep: "W-2 / 1099, last year's return, deduction receipts" },
        { who: "Sole proprietors, LLCs, S-Corps, corporations", prep: "P&L, bank statements, payroll records" },
        { who: "Shops and offices needing monthly books", prep: "Bank and card statements, employee details" },
        { who: "Starting or restructuring a business", prep: "Business plan, owner / member details" },
        { who: "Anyone who received an IRS or FTB notice", prep: "The notice and that year's return" },
        { who: "Anyone with accounts, income or property in Korea", prep: "Korean account balances and income records" },
      ],
    },
    tax: {
      title: "Tax Info",
      lead: "Key deadlines and documents for the 2027 filing season.",
      note: "General federal deadlines. Your situation may differ — please confirm with us.",
      checklistTitle: "Individual return checklist",
      checklist: ["Photo ID and SSN / ITIN", "W-2 and 1099 forms", "Last year's tax return", "Mortgage interest (1098) and property tax", "Tuition, medical and donation receipts", "Highest yearly balance of any foreign accounts"],
      faqTitle: "FAQ",
      faq: [
        { q: "Is there a consultation fee?", a: "Your first consultation is free. (Adjust to your policy.)" },
        { q: "Can I do this without visiting?", a: "Yes — documents can be sent by email, and we can talk by phone. (Sample)" },
        { q: "What if I miss a deadline?", a: "Penalties can apply, so it's best to reach out as soon as possible." },
      ],
    },
    contact: {
      title: "Book & Visit",
      lead: "Pick a time that works for you, or send us a message.",
      bookTitle: "Book a consultation",
      bookNote: "On the live site, bookings go straight into your Google Calendar.",
      days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      times: ["10:00", "11:00", "1:30", "3:00", "4:30"],
      pick: "Pick a day and time",
      picked: (d: string, t: string) => `You picked ${d} at ${t}. (This is a mockup — no booking is made.)`,
      formTitle: "Request a consultation",
      name: "Name",
      phone: "Phone",
      topic: "Topic",
      message: "How can we help?",
      submit: "Send request",
      sent: "This mockup doesn't send messages. On the live site, requests go straight to your inbox.",
      infoTitle: "Visit us",
      hours: "Office hours — to be filled in",
      parking: "Parking — to be filled in",
    },
    footer: "© 2027 Yohan Kim, CPA. This page is a mockup.",
  },
} as const;

// 2027 filing season, general federal dates (weekend dates already rolled forward).
const deadlines = {
  ko: [
    { d: "1월 15일", t: "2026년 4분기 예정세금 납부" },
    { d: "2월 1일", t: "W-2 · 1099-NEC 발급·제출" },
    { d: "3월 15일", t: "S-Corp · 파트너십 신고 (1120-S, 1065)" },
    { d: "4월 15일", t: "개인 소득세 신고 (1040) · FBAR · 1분기 예정세금" },
    { d: "10월 15일", t: "연장한 개인 소득세 신고 마감" },
  ],
  en: [
    { d: "Jan 15", t: "Q4 2026 estimated tax payment" },
    { d: "Feb 1", t: "W-2 and 1099-NEC filing" },
    { d: "Mar 15", t: "S-Corp and partnership returns (1120-S, 1065)" },
    { d: "Apr 15", t: "Individual returns (1040), FBAR, Q1 estimated tax" },
    { d: "Oct 15", t: "Extended individual returns due" },
  ],
};

const NAVY = "bg-[#0f2742]";

export default function YohanKimCpa() {
  const [lang, setLang] = useState<Lang>("ko");
  const [page, setPage] = useState<Page>("home");
  const nav = useMobileNav<HTMLDivElement>();
  const c = copy[lang];

  const go = (p: Page) => {
    setPage(p);
    nav.setOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const pages: Page[] = ["home", "about", "services", "tax", "contact"];

  return (
    <div className="min-h-screen bg-white pb-16 font-sans text-[#1b2430] sm:pb-0">
      {/* Header */}
      <header className="sticky top-[44px] z-40 border-b border-slate-200 bg-white/95 backdrop-blur" ref={nav.ref}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <button onClick={() => go("home")} className="text-left">
            <div className="text-lg font-bold tracking-tight text-[#0f2742]">{c.brand}</div>
            <div className="text-[11px] font-semibold tracking-[0.18em] text-slate-500">{c.brandSub}</div>
          </button>
          <nav className="hidden items-center gap-6 lg:flex">
            {pages.map((p) => (
              <button
                key={p}
                onClick={() => go(p)}
                className={`text-[15px] font-medium transition ${page === p ? "text-[#0f2742]" : "text-slate-500 hover:text-[#0f2742]"}`}
              >
                {c.nav[p]}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <LangToggle lang={lang} setLang={setLang} />
            <a href={PHONE_HREF} className="hidden rounded-full border border-[#0f2742] px-4 py-2 text-sm font-semibold text-[#0f2742] md:inline-block">
              {PHONE}
            </a>
            <button
              onClick={() => go("contact")}
              className="hidden rounded-full bg-[#c8913a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#b27f2f] sm:inline-block"
            >
              {c.bookCta}
            </button>
            <button className="p-2 text-[#0f2742] lg:hidden" aria-label="menu" onClick={() => nav.setOpen(!nav.open)}>
              <MenuIcon open={nav.open} size={22} />
            </button>
          </div>
        </div>
        {nav.open && (
          <div className="border-t border-slate-200 bg-white px-5 py-3 lg:hidden">
            {pages.map((p) => (
              <button key={p} onClick={() => go(p)} className="block w-full py-2.5 text-left text-base font-medium text-[#0f2742]">
                {c.nav[p]}
              </button>
            ))}
          </div>
        )}
      </header>

      {page === "home" && <Home lang={lang} go={go} />}
      {page === "about" && <About lang={lang} go={go} />}
      {page === "services" && <Services lang={lang} go={go} />}
      {page === "tax" && <Tax lang={lang} go={go} />}
      {page === "contact" && <Contact lang={lang} />}

      {/* Footer */}
      <footer className={`${NAVY} text-slate-300`}>
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-10 sm:grid-cols-2">
          <div>
            <div className="text-lg font-bold text-white">{c.brand}</div>
            <div className="mt-1 text-xs tracking-[0.18em] text-slate-400">{c.brandSub}</div>
          </div>
          <div className="space-y-1 text-sm sm:text-right">
            <div>{ADDRESS}</div>
            <div>
              <a href={PHONE_HREF}>{PHONE}</a> · <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            </div>
            <div className="pt-2 text-xs text-slate-500">{c.footer}</div>
          </div>
        </div>
      </footer>

      {/* Mobile sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 border-t border-slate-200 bg-white sm:hidden">
        <a href={PHONE_HREF} className="py-3.5 text-center text-[15px] font-semibold text-[#0f2742]">
          {c.callCta}
        </a>
        <button onClick={() => go("contact")} className="bg-[#c8913a] py-3.5 text-center text-[15px] font-semibold text-white">
          {c.bookCta}
        </button>
      </div>
    </div>
  );
}

function LangToggle({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="flex rounded-full border border-slate-300 p-0.5 text-xs font-semibold">
      {(["ko", "en"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`rounded-full px-2.5 py-1 ${lang === l ? "bg-[#0f2742] text-white" : "text-slate-500"}`}
        >
          {l === "ko" ? "한국어" : "EN"}
        </button>
      ))}
    </div>
  );
}

function SampleTag({ children }: { children: ReactNode }) {
  return <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 align-middle text-[11px] font-semibold text-amber-800">{children}</span>;
}

function PageHead({ title, lead }: { title: string; lead: string }) {
  return (
    <section className={`${NAVY} text-white`}>
      <div className="mx-auto max-w-6xl px-5 py-14 sm:py-16">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-lg text-slate-300">{lead}</p>
      </div>
    </section>
  );
}

function PhotoSlot({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-100 text-slate-400 ${className}`}>
      <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
      </svg>
      <span className="mt-2 text-sm font-medium">{label}</span>
    </div>
  );
}

function Deadlines({ lang }: { lang: Lang }) {
  return (
    <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
      {deadlines[lang].map((x) => (
        <li key={x.d} className="flex items-center gap-4 px-5 py-4">
          <span className="w-20 shrink-0 text-base font-bold text-[#0f2742]">{x.d}</span>
          <span className="text-[15px] text-slate-700">{x.t}</span>
        </li>
      ))}
    </ul>
  );
}

function Home({ lang, go }: { lang: Lang; go: (p: Page) => void }) {
  const c = copy[lang];
  return (
    <>
      {/* Hero */}
      <section className={`${NAVY} text-white`}>
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 sm:py-20 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <div className="text-xs font-semibold tracking-[0.2em] text-[#e2b56b]">{c.hero.eyebrow}</div>
            <h1 className="mt-4 text-[34px] font-bold leading-tight tracking-tight sm:text-5xl">
              {c.hero.title[0]}
              <br />
              {c.hero.title[1]}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">{c.hero.body}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => go("contact")} className="rounded-full bg-[#c8913a] px-6 py-3.5 text-base font-semibold text-white hover:bg-[#b27f2f]">
                {c.bookCta}
              </button>
              <a href={PHONE_HREF} className="rounded-full border border-white/40 px-6 py-3.5 text-base font-semibold text-white hover:bg-white/10">
                {c.callCta} {PHONE}
              </a>
            </div>
          </div>
          <PhotoSlot label={c.greeting.photo} className="aspect-[4/5] w-full max-w-sm justify-self-center border-white/30 bg-white/5 text-slate-300" />
        </div>
      </section>

      {/* Trust row */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-8 sm:grid-cols-4">
          {c.trust.map((x) => (
            <div key={x.l} className="text-center">
              <div className="text-2xl font-bold text-[#0f2742]">{x.v}</div>
              <div className="mt-1 text-sm text-slate-600">{x.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Services */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-2xl font-bold tracking-tight text-[#0f2742] sm:text-3xl">
          {c.servicesTitle}
          <SampleTag>{c.sample}</SampleTag>
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {c.services.map((s) => (
            <button
              key={s.t}
              onClick={() => go("services")}
              className="rounded-2xl border border-slate-200 p-6 text-left transition hover:border-[#0f2742] hover:shadow-sm"
            >
              <div className="text-lg font-semibold text-[#0f2742]">{s.t}</div>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{s.d}</p>
            </button>
          ))}
        </div>
        <button onClick={() => go("services")} className="mt-6 text-sm font-semibold text-[#c8913a]">
          {c.servicesMore}
        </button>
      </section>

      {/* Greeting */}
      <section className="bg-slate-50">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[1fr_1.4fr]">
          <PhotoSlot label={c.greeting.photo} className="aspect-square w-full max-w-xs justify-self-center" />
          <div>
            <div className="text-xs font-semibold tracking-[0.2em] text-[#c8913a]">{c.greeting.eyebrow}</div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#0f2742] sm:text-3xl">{c.greeting.title}</h2>
            <p className="mt-4 text-lg leading-relaxed text-slate-600">{c.greeting.body}</p>
            <button onClick={() => go("about")} className="mt-6 text-sm font-semibold text-[#c8913a]">
              {c.greeting.more}
            </button>
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-2xl font-bold tracking-tight text-[#0f2742] sm:text-3xl">{c.reviewsTitle}</h2>
        <p className="mt-2 text-sm text-amber-700">{c.reviewsNote}</p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {c.reviews.map((r) => (
            <figure key={r.a} className="rounded-2xl border border-slate-200 p-6">
              <div className="text-[#c8913a]" aria-hidden>★★★★★</div>
              <blockquote className="mt-3 text-[15px] leading-relaxed text-slate-700">“{r.q}”</blockquote>
              <figcaption className="mt-4 text-sm font-medium text-slate-500">{r.a}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Deadlines */}
      <section className="bg-slate-50">
        <div className="mx-auto max-w-3xl px-5 py-16">
          <h2 className="text-2xl font-bold tracking-tight text-[#0f2742] sm:text-3xl">{c.deadlinesTitle}</h2>
          <div className="mt-6">
            <Deadlines lang={lang} />
          </div>
          <button onClick={() => go("tax")} className="mt-5 text-sm font-semibold text-[#c8913a]">
            {c.deadlinesMore}
          </button>
        </div>
      </section>

      <FinalCta lang={lang} go={go} />
    </>
  );
}

function FinalCta({ lang, go }: { lang: Lang; go: (p: Page) => void }) {
  const c = copy[lang];
  return (
    <section className="mx-auto max-w-6xl px-5 py-16">
      <div className={`${NAVY} rounded-3xl px-8 py-12 text-center text-white`}>
        <h2 className="text-2xl font-bold sm:text-3xl">{c.finalCta.title}</h2>
        <p className="mt-3 text-slate-300">{c.finalCta.body}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button onClick={() => go("contact")} className="rounded-full bg-[#c8913a] px-6 py-3.5 font-semibold text-white hover:bg-[#b27f2f]">
            {c.bookCta}
          </button>
          <a href={PHONE_HREF} className="rounded-full border border-white/40 px-6 py-3.5 font-semibold text-white hover:bg-white/10">
            {c.callCta} {PHONE}
          </a>
        </div>
      </div>
    </section>
  );
}

function About({ lang, go }: { lang: Lang; go: (p: Page) => void }) {
  const a = copy[lang].about;
  return (
    <>
      <PageHead title={a.title} lead={a.lead} />
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[1fr_1.4fr]">
        <PhotoSlot label={copy[lang].greeting.photo} className="aspect-[4/5] w-full max-w-sm" />
        <div>
          <p className="text-lg leading-relaxed text-slate-600">{a.body}</p>
          <h2 className="mt-10 text-xl font-bold text-[#0f2742]">{a.credTitle}</h2>
          <ul className="mt-4 space-y-2 text-[15px] text-slate-700">
            {a.creds.map((x) => (
              <li key={x} className="flex gap-2">
                <span className="text-[#c8913a]">•</span>
                {x}
              </li>
            ))}
          </ul>
          <h2 className="mt-10 text-xl font-bold text-[#0f2742]">{a.principlesTitle}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {a.principles.map((p) => (
              <div key={p.t} className="rounded-xl bg-slate-50 p-4">
                <div className="font-semibold text-[#0f2742]">{p.t}</div>
                <div className="mt-1 text-sm text-slate-600">{p.d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 pb-4">
        <PhotoSlot label={a.officePhoto} className="h-56 w-full" />
      </section>
      <FinalCta lang={lang} go={go} />
    </>
  );
}

function Services({ lang, go }: { lang: Lang; go: (p: Page) => void }) {
  const c = copy[lang];
  const s = c.servicesPage;
  return (
    <>
      <PageHead title={s.title} lead={s.lead} />
      <section className="mx-auto max-w-6xl space-y-4 px-5 py-16">
        <p className="text-sm text-amber-700">
          <SampleTag>{c.sample}</SampleTag>
        </p>
        {c.services.map((svc, i) => (
          <div key={svc.t} className="grid gap-4 rounded-2xl border border-slate-200 p-6 md:grid-cols-[1.2fr_1fr_1fr_auto] md:items-center">
            <div>
              <div className="text-lg font-semibold text-[#0f2742]">{svc.t}</div>
              <p className="mt-1 text-[15px] text-slate-600">{svc.d}</p>
            </div>
            <div className="text-sm">
              <div className="font-semibold text-slate-500">{s.who}</div>
              <div className="mt-1 text-slate-700">{s.details[i].who}</div>
            </div>
            <div className="text-sm">
              <div className="font-semibold text-slate-500">{s.prep}</div>
              <div className="mt-1 text-slate-700">{s.details[i].prep}</div>
            </div>
            <button onClick={() => go("contact")} className="rounded-full border border-[#c8913a] px-4 py-2 text-sm font-semibold text-[#c8913a] hover:bg-[#c8913a] hover:text-white">
              {s.ask}
            </button>
          </div>
        ))}
      </section>
      <FinalCta lang={lang} go={go} />
    </>
  );
}

function Tax({ lang, go }: { lang: Lang; go: (p: Page) => void }) {
  const t = copy[lang].tax;
  return (
    <>
      <PageHead title={t.title} lead={t.lead} />
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-2">
        <div>
          <Deadlines lang={lang} />
          <p className="mt-3 text-sm text-slate-500">{t.note}</p>
        </div>
        <div>
          <h2 className="text-xl font-bold text-[#0f2742]">{t.checklistTitle}</h2>
          <ul className="mt-4 space-y-2.5">
            {t.checklist.map((x) => (
              <li key={x} className="flex items-start gap-3 text-[15px] text-slate-700">
                <span className="mt-0.5 inline-block h-5 w-5 shrink-0 rounded border-2 border-[#0f2742]/40" aria-hidden />
                {x}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="bg-slate-50">
        <div className="mx-auto max-w-3xl px-5 py-16">
          <h2 className="text-xl font-bold text-[#0f2742]">{t.faqTitle}</h2>
          <div className="mt-5 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {t.faq.map((f) => (
              <details key={f.q} className="group px-5 py-4">
                <summary className="cursor-pointer list-none font-semibold text-[#0f2742]">
                  {f.q}
                  <span className="float-right text-slate-400 group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-[15px] text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <FinalCta lang={lang} go={go} />
    </>
  );
}

function Contact({ lang }: { lang: Lang }) {
  const c = copy[lang].contact;
  const services = copy[lang].services;
  const [day, setDay] = useState<number | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  const input = "w-full rounded-xl border border-slate-300 px-4 py-3 text-[15px] outline-none focus:border-[#0f2742]";

  return (
    <>
      <PageHead title={c.title} lead={c.lead} />
      <section className="mx-auto grid max-w-6xl gap-8 px-5 py-16 lg:grid-cols-2">
        {/* Booking */}
        <div className="rounded-2xl border border-slate-200 p-6">
          <h2 className="text-xl font-bold text-[#0f2742]">{c.bookTitle}</h2>
          <p className="mt-1 text-sm text-slate-500">{c.bookNote}</p>
          <div className="mt-5 grid grid-cols-5 gap-2">
            {c.days.map((d, i) => (
              <button
                key={d}
                onClick={() => setDay(i)}
                className={`rounded-xl border py-3 text-sm font-semibold ${day === i ? "border-[#0f2742] bg-[#0f2742] text-white" : "border-slate-300 text-slate-700"}`}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {c.times.map((t) => (
              <button
                key={t}
                onClick={() => setTime(t)}
                className={`rounded-xl border py-2.5 text-sm ${time === t ? "border-[#c8913a] bg-[#c8913a] text-white" : "border-slate-300 text-slate-700"}`}
              >
                {t}
              </button>
            ))}
          </div>
          <p className="mt-4 text-sm font-medium text-[#0f2742]">{day !== null && time ? c.picked(c.days[day], time) : c.pick}</p>
        </div>

        {/* Form */}
        <form onSubmit={onSubmit} className="rounded-2xl border border-slate-200 p-6">
          <h2 className="text-xl font-bold text-[#0f2742]">{c.formTitle}</h2>
          <div className="mt-5 grid gap-3">
            <input className={input} placeholder={c.name} />
            <input className={input} placeholder={c.phone} type="tel" />
            <select className={input} defaultValue="">
              <option value="" disabled>
                {c.topic}
              </option>
              {services.map((s) => (
                <option key={s.t}>{s.t}</option>
              ))}
            </select>
            <textarea className={`${input} h-28`} placeholder={c.message} />
            <button type="submit" className="rounded-full bg-[#c8913a] py-3.5 font-semibold text-white hover:bg-[#b27f2f]">
              {c.submit}
            </button>
            {sent && <p className="text-sm text-amber-700">{c.sent}</p>}
          </div>
        </form>
      </section>

      {/* Visit */}
      <section className="bg-slate-50">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <h2 className="text-xl font-bold text-[#0f2742]">{c.infoTitle}</h2>
            <ul className="mt-4 space-y-3 text-[15px] text-slate-700">
              <li>{ADDRESS}</li>
              <li>
                <a href={PHONE_HREF} className="font-semibold text-[#0f2742]">
                  {PHONE}
                </a>
              </li>
              <li>
                <a href={`mailto:${EMAIL}`} className="text-[#0f2742]">
                  {EMAIL}
                </a>
              </li>
              <li className="text-slate-500">{c.hours}</li>
              <li className="text-slate-500">{c.parking}</li>
            </ul>
          </div>
          <iframe
            title="map"
            src={MAP_SRC}
            className="h-80 w-full rounded-2xl border border-slate-200"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </>
  );
}
