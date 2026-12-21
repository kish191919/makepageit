"use client";

import Image from "next/image";
import { Noto_Serif_KR } from "next/font/google";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMobileNav } from "@/lib/useMobileNav";
import { MenuIcon } from "@/components/MenuIcon";

// Mockup for VINEYARD CONSULTING SERVICE, INC. (상담전문가 Paul Lee): business working capital and
// commercial loan consulting for Korean-American business owners, nationwide.
// Content comes from the client's two newspaper flyers (received 2026-12-18): programs, terms, "1997년부터",
// O.A.C wording, phone and email. Rates follow the first flyer (6.75%); the second flyer says 5.7% / 5.5% and
// funds the short-term loan in 3–4 days instead of 7. Confirm both with the client.
// Layout follows the reference sites reviewed on 2026-12-18: crestmontcapital.com (program cards with a key-terms
// panel, numbered disclosures), lendio.com (eligibility finder in the hero, licence line in the footer),
// unitedcapitalsource.com (multi-step request form, phone-first contact block) and nationalbusinesscapital.com
// (stat row, bank-vs-us comparison table).
// Photos are Unsplash stand-ins (the consultant photo deliberately shows no face). The greeting, client reviews, blog
// posts and the licence number are placeholders, marked (예시) / (기재 예정) on the page.
// Blog page added 2026-12-20 (quote: $85/mo incl. blog + database). Posts are samples; in the live site they come
// from the database and the client can add them.

const serifFont = Noto_Serif_KR({ weight: ["600", "700"], subsets: ["latin"], display: "swap" });
const serif = serifFont.className;

type Lang = "ko" | "en";
type Page = "home" | "programs" | "cannabis" | "about" | "blog" | "contact";
type BlogCat = "guide" | "story" | "cannabis" | "news";
type ProgramKey = "credit" | "quick" | "term" | "equity" | "cannabis";
type SectionProps = { lang: Lang; go: (p: Page, anchor?: string) => void };
type QuizProps = { onQuiz: (answers: number[]) => void };

const PHONE = "310.916.7061";
const PHONE_HREF = "tel:+13109167061";
const EMAIL = "Paulslee@hotmail.com";

// Palette: deep vine green for trust, harvest gold for every call to action (ink text on gold for contrast).
const INK = "#0e2a22";
const FOREST = "#1d4a3a";
const GOLD = "#d4a53a";
const GOLD_DK = "#9a7219";
const CREAM = "#f7f4ec";
const LEAF = "#e7efe9";

const img = (id: string, w = 1600) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;
const P = {
  owner: "1556740738-b6a63e27c4df", // small business owner at the counter
  restaurant: "1517248135467-4c7edcad34c4",
  market: "1534723452862-4c874018d66d",
  apparel: "1441986300917-64674bd600d8",
  construction: "1541888946425-d81bb19240f5",
  la: "1515896769750-31548aa180ed", // LA skyline with palms at dusk
  field: "1620200423727-8127f75d7f53", // green rows at sunrise
  cannabis: "1503262028195-93c528f03218",
  profile: "1507679799987-c73779587ccf", // suit, no face
  handshake: "1521791136064-7986c2920216",
  signing: "1450101499163-c8848c66ca85",
  meeting: "1600880292203-757bb62b4baf",
};

const HOME_PROGRAMS: ProgramKey[] = ["credit", "quick", "term", "equity"];

const ICONS = {
  phone: "M3 5a2 2 0 012-2h2l2 5-2.5 1.5a11 11 0 005 5L13 12l5 2v2a2 2 0 01-2 2A15 15 0 013 5z",
  mail: "M3 6h14v9H3zM3 6l7 5 7-5",
  pin: "M10 18s6-5.5 6-10a6 6 0 10-12 0c0 4.5 6 10 6 10zM10 10a2 2 0 100-4 2 2 0 000 4z",
  doc: "M6 2.5h5.5L15 6v11.5H6zM11.5 2.5V6H15M8.5 10h4M8.5 13h4",
  gauge: "M3.5 14a6.5 6.5 0 0113 0M10 14l3-4.5M3.5 17h13",
  layers: "M10 3l7 4-7 4-7-4zM3 10.5l7 4 7-4M3 14l7 4 7-4",
  bolt: "M11 2L4.5 11H9l-1 7 6.5-9H10z",
  person: "M10 9.5a3 3 0 100-6 3 3 0 000 6zM4 17.5a6 6 0 0112 0",
  leaf: "M4.5 15.5C4.5 9 9 4.5 16 4.5c0 7-4.5 11-11.5 11zM4.5 15.5L11 9",
  check: "M4.5 10.5l3.5 3.5 7.5-8",
  building: "M3 17.5h14M5 17.5V7l5-3 5 3v10.5M8.5 17.5v-4h3v4",
  shield: "M10 2.5l6 2.5v4.5c0 4-2.6 6.8-6 8-3.4-1.2-6-4-6-8V5z",
  chat: "M3.5 4.5h13v9h-7l-4 3v-3h-2z",
  compare: "M10 3v14M4 6h12M4 6l-2 5a2.5 2.5 0 005 0zM16 6l-2 5a2.5 2.5 0 005 0zM7 17h6",
  box: "M3 6.5L10 3l7 3.5v7L10 17l-7-3.5zM3 6.5L10 10l7-3.5M10 10v7",
  store: "M3 8l1.5-4.5h11L17 8M3 8h14M3 8a2.3 2.3 0 004.7 0 2.3 2.3 0 004.6 0 2.3 2.3 0 004.7 0M4.5 10.5v6.5h11v-6.5",
  users: "M7.5 9a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM2.5 16a5 5 0 0110 0M13.5 9.5a2 2 0 100-4M15 16h2.5a4 4 0 00-3.5-4",
  refresh: "M16 6.5A6.5 6.5 0 004 8M4 3.5V8h4.5M4 13.5A6.5 6.5 0 0016 12M16 16.5V12h-4.5",
} as const;
type IconName = keyof typeof ICONS;

// Copy is kept short on purpose: the client prefers little text. Secondary explanations live behind
// <More> toggles (programs page, cannabis page, greeting) and FAQ accordions, which start closed.
const copy = {
  ko: {
    brandSub: "CONSULTING SERVICE, INC.",
    // Header line under VINEYARD: says "business loans" so the grape mark is not read as a winery.
    brandTag: "한인 사업자 융자 컨설팅",
    nav: { home: "홈", programs: "융자 프로그램", cannabis: "Cannabis 융자", about: "회사 소개", blog: "블로그", contact: "상담 신청" },
    call: "전화 상담",
    apply: "상담 신청",
    more: "자세히 보기",
    less: "접기",
    hero: {
      eyebrow: "SINCE 1997 · 한인 사업체 운영자금",
      title: ["세금보고·크레딧 문제로", "은행에서 거절당하셨나요?"],
      body: "부동산 에퀴티나 꾸준한 매상이 있다면 길이 있습니다.",
      chips: ["영주권 유무 무관", "미 전 지역", "사업체 방문 상담"],
    },
    finder: {
      title: "30초 융자 찾기",
      qs: [
        { q: "필요하신 금액은?", opts: ["$5만 미만", "$5만 – $50만", "$50만 – $200만", "$200만 이상"] },
        { q: "크레딧 점수는?", opts: ["680점 이상", "540 – 679점", "540점 미만", "잘 모르겠어요"] },
        { q: "가장 가까운 상황은?", opts: ["부동산 에퀴티가 있어요", "여러 대출을 정리하고 싶어요", "급하게 운영자금이 필요해요", "Cannabis 사업체예요"] },
      ],
      back: "이전",
      resultTitle: "상담 가능한 프로그램",
      lowCredit: "540점 미만도 단기론이나 부동산 에퀴티로 가능할 수 있습니다.",
      note: "최종 조건은 심사(O.A.C) 후 확정",
      restart: "다시 하기",
    },
    stats: [
      { n: "Since 1997", l: "한인 커뮤니티와 함께" },
      { n: "$1만 – $2천만", l: "융자 규모" },
      { n: "이틀", l: "Term론 가승인" },
      { n: "미 전 지역", l: "50개 주 상담" },
    ],
    pains: {
      eyebrow: "WHO WE HELP",
      title: "이런 이유로 거절당하셨나요?",
      items: [
        { icon: "doc", t: "세금보고 소득이 적어서", d: "에퀴티·매상으로 상담", to: "equity" },
        { icon: "gauge", t: "크레딧 점수 때문에", d: "540점부터 · 단기론은 모든 크레딧", to: "quick" },
        { icon: "layers", t: "대출이 여러 곳이라서", d: "한 곳으로 통합", to: "term" },
        { icon: "bolt", t: "급하게 자금이 필요해서", d: "이틀 만에 가승인", to: "quick" },
        { icon: "person", t: "영주권이 없어서", d: "영주권 유무 관계없이 상담", to: "contact" },
        { icon: "leaf", t: "Cannabis 업종이라서", d: "미 전 지역 취급", to: "cannabis" },
      ],
    },
    programsSec: {
      eyebrow: "LOAN PROGRAMS",
      title: "융자 프로그램",
      termsLabel: "주요 조건",
      cannabisCta: "Cannabis 융자 안내",
    },
    programs: {
      credit: {
        tag: "크레딧 680점 이상",
        name: "크레딧 라인 · 텀론",
        for: "크레딧이 좋은 사업체를 위한 프로그램",
        terms: [["연 이자", "6.75%부터"], ["기간", "최장 5년"], ["형태", "크레딧 라인 / 텀론"]],
        more: [["크레딧", "680점 이상"], ["상환", "월 페이먼트"]],
        detail: ["크레딧 라인은 필요할 때 꺼내 쓰고, 쓴 만큼만 이자를 냅니다.", "텀론은 최장 5년 동안 월 페이먼트로 갚습니다."],
      },
      quick: {
        tag: "크레딧 540점 이상",
        name: "급한 운영자금",
        for: "급여·재고·렌트 등 당장 필요한 운영자금",
        terms: [["금액", "$10,000 – $10,000,000"], ["기간", "최장 2년"], ["지역", "미 전 지역"]],
        more: [["크레딧", "540점 이상 · 단기론은 모든 크레딧"]],
        detail: ["크레딧 540점부터 상담하며, 단기론은 모든 크레딧을 취급합니다.", "급여·재고·렌트·장비 등 운영자금 전반에 쓸 수 있습니다."],
      },
      term: {
        tag: "3 · 5 · 7 · 10년",
        name: "비즈니스 Term론",
        for: "흩어진 대출을 하나로 모으는 장기 텀론",
        terms: [["연 이자", "우대금리 + 2.25% – 12.95% APR"], ["금액", "$20,000 – $20,000,000"], ["가승인", "간단한 서류 · 이틀"]],
        more: [["기간", "3 · 5 · 7 · 10년 · 월 페이"]],
        detail: ["팩토링·SBA·1, 2, 3차 담보론을 한 곳으로 모아(Consolidation Loan) 월 페이먼트를 정리합니다.", "한국계 은행이나 타은행에서 받은 대출도 통합할 수 있습니다."],
      },
      equity: {
        tag: "1 – 3년 단기론",
        name: "부동산 에퀴티 상업용 론",
        for: "부동산 에퀴티로 받는 1 – 3년 상업용 론",
        terms: [["금액", "$2,000,000 – $20,000,000"], ["기간", "1 – 3년"], ["펀딩", "약 7일"]],
        more: [["대상", "세금보고·크레딧 문제로 거절된 분"]],
        detail: ["세금보고·크레딧 문제로 은행에서 거절당했지만 부동산 에퀴티가 있는 분을 위한 Private Loan입니다.", "약 7일에 펀딩됩니다 (O.A.C)."],
      },
      cannabis: {
        tag: "미 전 지역",
        name: "Cannabis Dispensary 운영자금",
        for: "은행이 꺼리는 Dispensary 업계, 미 전 지역 취급",
        terms: [["업종", "Cannabis Dispensary"], ["지역", "미 전 지역"], ["조건", "O.A.C"]],
        more: [],
        detail: [],
      },
    },
    process: {
      eyebrow: "HOW IT WORKS",
      title: "전화 한 통으로 시작합니다",
      steps: [
        { t: "전화 상담", d: "한국어로 편하게" },
        { t: "간단한 서류", d: "세금보고서 · 은행 명세서" },
        { t: "금융기관 연결", d: "필요시 사업체 방문" },
        { t: "승인 · 펀딩", d: "Term론 이틀 가승인" },
      ],
    },
    aboutT: {
      eyebrow: "상담전문가 PAUL LEE",
      title: ["1997년부터,", "정직하게 도와 왔습니다"],
      points: ["처음부터 끝까지 한국어 상담", "여러 금융기관 조건 비교", "필요시 은행 담당자와 사업체 방문"],
      role: "상담전문가 · Vineyard Consulting",
      more: "회사 소개 보기",
    },
    industries: {
      eyebrow: "INDUSTRIES",
      title: "한인 업종 대부분 상담합니다",
      photos: [
        { id: P.restaurant, t: "식당 · 카페" },
        { id: P.market, t: "마켓 · 리커" },
        { id: P.apparel, t: "의류 · 도매" },
        { id: P.construction, t: "건설 · 부동산" },
      ],
      list: ["세탁소", "뷰티 · 네일", "주유소 · 모텔", "병원 · 클리닉", "물류 · 운송", "Cannabis Dispensary"],
    },
    reviews: {
      eyebrow: "고객 후기 (예시)",
      title: "사장님들의 이야기",
      items: [
        { q: "세금보고 때문에 은행에서 거절됐는데, 건물 에퀴티로 해결했습니다.", who: "(예시) 식당 · Garden Grove, CA" },
        { q: "세 곳에 흩어진 대출을 월 페이먼트 하나로 정리했습니다.", who: "(예시) 의류 도매 · Los Angeles, CA" },
        { q: "영주권이 없어 포기했었는데, 한국어로 친절하게 안내해 주셨습니다.", who: "(예시) 뷰티 서플라이 · Duluth, GA" },
      ],
      note: "예시 후기입니다. 실제 후기로 바꿔 넣습니다.",
    },
    faq: {
      eyebrow: "FAQ",
      title: "자주 묻는 질문",
      items: [
        { q: "영주권이 없어도 융자가 되나요?", a: "네. 영주권 유무와 관계없이 모든 사업자가 상담하실 수 있습니다 (O.A.C)." },
        { q: "크레딧 점수가 낮아도 되나요?", a: "급한 운영자금은 540점부터, 단기론은 모든 크레딧을 상담합니다." },
        { q: "어떤 서류가 필요한가요?", a: "보통 세금보고서와 사업체 은행 명세서입니다. 프로그램마다 달라 전화로 안내해 드립니다." },
        { q: "얼마나 빨리 받을 수 있나요?", a: "Term론은 이틀 만에 가승인, 1 – 3년 단기론은 약 7일에 펀딩됩니다 (O.A.C)." },
        { q: "캘리포니아 밖에 있어도 되나요?", a: "네. 미 전 지역 취급합니다." },
        { q: "O.A.C가 무슨 뜻인가요?", a: "On Approved Credit. 금액·금리·기간이 심사 후 확정된다는 뜻입니다." },
      ],
    },
    cta: {
      title: "일차적으로 전화 주시면 자세한 내용을 알려 드립니다",
    },
    homeBlog: { eyebrow: "NEWS", title: "최근 소식", all: "블로그 전체 보기" },
    close: "닫기",
    pauseVideo: "영상 멈춤",
    playVideo: "영상 재생",
    showAll: "모두 보기",
    otherIndustries: "그 밖의 업종",
    programsPage: {
      eyebrow: "LOAN PROGRAMS",
      title: "융자 프로그램",
      lead: "사업체에 맞는 Line of Credit · Term Loan",
      jump: "바로가기",
      compare: {
        eyebrow: "BANK vs VINEYARD",
        title: "은행에서 안 된다고 하셨나요?",
        cols: ["상황", "일반 은행", "Vineyard"],
        rows: [
          ["세금보고 소득이 적을 때", "거절되기 쉬움", "매상·에퀴티로 상담"],
          ["크레딧 540 – 679점", "승인 어려움", "운영자금 상담 가능"],
          ["영주권이 없을 때", "조건이 까다로움", "관계없이 상담"],
          ["대출이 여러 곳일 때", "각각 따로 상환", "한 곳으로 통합"],
          ["결과까지 걸리는 시간", "길어지기 쉬움", "Term론 이틀 가승인"],
          ["Cannabis 업종", "대부분 거래 안 함", "미 전 지역 취급"],
        ],
      },
      noticeTitle: "꼭 확인해 주세요",
    },
    cannabisPage: {
      eyebrow: "CANNABIS DISPENSARY INDUSTRY",
      title: "Cannabis Dispensary 운영자금",
      lead: "은행이 꺼리는 업종, 미 전 지역 취급합니다 (O.A.C)",
      whyEyebrow: "WHY VINEYARD",
      whyTitle: "은행에서 거절당한 Dispensary 사장님께",
      whyBody: "이 업계를 취급하는 금융기관과 연결해 드립니다.",
      whyMore: "왜 은행이 거절하나요?",
      whyDetail: "Cannabis는 연방법 규제 때문에 많은 은행이 거래를 꺼립니다. 매상이 좋아도 운영자금을 구하기 어려운 이유입니다.",
      usesTitle: "이런 자금이 필요할 때",
      uses: [
        { icon: "box", t: "재고 구매" },
        { icon: "store", t: "매장 확장 · 리모델링" },
        { icon: "shield", t: "장비 · 보안 시설" },
        { icon: "users", t: "급여 · 운영비" },
        { icon: "refresh", t: "기존 고금리 자금 정리" },
      ],
      checkTitle: "상담 때 확인하는 내용 (예시)",
      check: ["주(State) 정부 Cannabis 라이선스", "영업 기간과 월 매출", "사업체·대표자 신용기록", "부동산·장비 등 담보 여부"],
      checkNote: "해당 주에서 라이선스를 받은 사업체가 대상입니다.",
    },
    aboutPage: {
      eyebrow: "ABOUT US",
      title: "회사 소개",
      lead: "1997년부터 한인 사업체 운영자금을 돕고 있습니다",
      greetEyebrow: "인사말 (예시)",
      greetTitle: "안녕하세요, Paul Lee입니다",
      greet: "1997년부터 세금보고나 크레딧 문제로 은행에서 거절당한 사장님들을 도와 왔습니다. 혼자 고민하지 마시고 일차적으로 전화 주세요.",
      greetMore: "인사말 더 보기",
      greetRest: [
        "사업체의 매상과 부동산 에퀴티, 서류를 잘 정리하면 길이 보이는 경우가 많습니다.",
        "사장님 사업체에 맞는 금융기관을 찾고, 필요할 때는 은행 담당자와 함께 사업체를 직접 방문합니다.",
      ],
      sign: "Vineyard Consulting Service, Inc. 상담전문가",
      valuesEyebrow: "OUR WAY",
      valuesTitle: "이렇게 일합니다",
      values: [
        { icon: "shield", t: "정직하게", d: "1997년부터 쌓아 온 신뢰" },
        { icon: "building", t: "직접 찾아갑니다", d: "은행 담당자와 사업체 방문" },
        { icon: "compare", t: "여러 곳을 비교합니다", d: "한국계 은행 · 타은행 · 금융기관" },
        { icon: "chat", t: "누구나 상담합니다", d: "영주권 · 크레딧 관계없이" },
      ],
      verse: "여호와를 자기의 하나님으로 삼은 나라 곧 하나님의 기업으로 선택된 백성은 복이 있도다",
      verseRef: "시편 33편 12절",
      companyTitle: "회사 정보",
      company: [
        ["회사명", "Vineyard Consulting Service, Inc."],
        ["상담전문가", "Paul Lee"],
        ["전화", PHONE],
        ["이메일", EMAIL],
        ["상담 지역", "미 전 지역 · 필요시 사업체 방문"],
        ["라이선스", "California Financing Law License No. (기재 예정)"],
      ],
    },
    blogPage: {
      eyebrow: "BLOG",
      title: "블로그",
      lead: "융자 소식과 상담 사례를 전해 드립니다",
      sample: "글은 예시입니다",
      all: "전체",
      cats: { guide: "융자 가이드", story: "상담 사례", cannabis: "Cannabis", news: "회사 소식" },
      read: "읽어 보기",
      back: "목록으로",
      more: "다른 글",
      askTitle: "우리 사업체도 가능할까요?",
      askBody: "일차적으로 전화 주시면 자세한 내용을 알려 드립니다.",
      posts: [
        {
          id: "new-website",
          cat: "news",
          date: "2026-12-15",
          photo: "handshake",
          t: "Vineyard Consulting 홈페이지를 새로 열었습니다",
          ex: "30초 융자 찾기와 상담 신청서로 더 빠르게 상담받으실 수 있습니다.",
          body: [
            "1997년부터 한인 사업체와 함께해 온 Vineyard Consulting이 홈페이지를 새로 열었습니다.",
            "첫 화면의 ‘30초 융자 찾기’로 사업체에 맞는 프로그램을 먼저 확인해 보세요. 상담 신청서를 남기시면 대표가 직접 연락드립니다.",
            "앞으로 이 블로그에 융자 소식과 상담 사례를 꾸준히 올리겠습니다.",
          ],
        },
        {
          id: "low-tax-income",
          cat: "guide",
          date: "2026-12-08",
          photo: "owner",
          t: "세금보고 소득이 적어도 운영자금을 받을 수 있을까요?",
          ex: "은행에서 가장 흔한 거절 사유와, 매상·부동산 에퀴티로 길을 찾는 방법.",
          body: [
            "한인 사업체가 은행에서 거절당하는 가장 흔한 이유는 세금보고 소득이 실제 매상보다 적게 잡혀 있기 때문입니다.",
            "이럴 때는 소득 대신 꾸준한 매상이나 부동산 에퀴티를 기준으로 보는 금융기관을 찾는 것이 방법입니다.",
            "최근 은행 거래 내역과 사업체 기본 서류를 준비해 두시면 상담이 빨라집니다. 최종 조건은 심사(O.A.C) 후 확정됩니다.",
          ],
        },
        {
          id: "restaurant-story",
          cat: "story",
          date: "2026-12-01",
          photo: "restaurant",
          t: "은행에서 거절당한 LA 식당, 리모델링 자금을 마련하다 (예시)",
          ex: "세금보고 소득 때문에 거절당한 식당이 매상 기준 프로그램으로 자금을 마련한 과정입니다.",
          body: [
            "LA에서 오래 식당을 운영해 오신 사장님은 주방 리모델링 자금이 필요했지만, 세금보고 소득 때문에 거래 은행에서 거절당하셨습니다.",
            "첫 전화 상담에서 월 매상과 영업 기간을 확인하고, 매상을 기준으로 심사하는 금융기관을 연결해 드렸습니다.",
            "서류를 정리해 제출한 뒤 가승인을 받으셨고, 리모델링을 예정대로 시작하셨습니다.",
          ],
        },
        {
          id: "cannabis-funding",
          cat: "cannabis",
          date: "2026-11-20",
          photo: "cannabis",
          t: "Cannabis Dispensary, 은행 대신 어디서 자금을 구하나요?",
          ex: "은행이 거래를 꺼리는 업종도 이 업계를 취급하는 금융기관이 따로 있습니다.",
          body: [
            "Cannabis는 연방법 규제 때문에 많은 은행이 거래를 꺼립니다. 매상이 좋아도 운영자금을 구하기 어려운 이유입니다.",
            "이 업계를 취급하는 금융기관은 따로 있습니다. 상담 때는 주 정부 라이선스, 영업 기간, 월 매출을 먼저 확인합니다.",
            "재고 구매, 매장 확장, 보안 시설, 기존 고금리 자금 정리 등에 쓰실 수 있습니다.",
          ],
        },
        {
          id: "consolidation",
          cat: "guide",
          date: "2026-11-08",
          photo: "signing",
          t: "여러 곳의 대출, 하나로 합치면 무엇이 좋아지나요?",
          ex: "상환일과 금리가 제각각인 대출을 Term Loan 하나로 정리하는 방법.",
          body: [
            "여러 곳에 나뉜 대출은 상환일과 금리가 제각각이라 관리가 어렵고, 매달 나가는 돈도 커지기 쉽습니다.",
            "Term Loan으로 한 곳에 통합하면 상환이 한 번으로 줄고, 조건에 따라 월 부담도 낮아질 수 있습니다.",
            "지금 갚고 계신 대출 목록과 잔액을 메모해 두시면 상담이 빨라집니다.",
          ],
        },
        {
          id: "documents",
          cat: "guide",
          date: "2026-10-25",
          photo: "meeting",
          t: "상담 전에 준비하면 좋은 서류",
          ex: "미리 준비해 두시면 상담부터 가승인까지 시간이 줄어듭니다.",
          body: [
            "사업자 등록 서류(Business License, EIN), 최근 은행 거래 내역, 최근 세금보고서를 준비해 주세요.",
            "부동산 에퀴티로 상담하실 경우에는 부동산 관련 서류도 함께 보시면 좋습니다.",
            "서류가 다 갖춰지지 않아도 괜찮습니다. 일차적으로 전화 주시면 필요한 것부터 알려 드립니다.",
          ],
        },
      ],
    },
    contactPage: {
      eyebrow: "GET STARTED",
      title: "상담 신청",
      lead: "일차적으로 전화 주시면 자세한 내용을 알려 드립니다",
      callTitle: "가장 빠른 상담은 전화입니다",
      callBody: "한국어로 편하게 말씀하세요.",
      info: [
        { icon: "mail", t: "이메일", v: EMAIL },
        { icon: "pin", t: "상담 지역", v: "미 전 지역 · 필요시 사업체 방문" },
        { icon: "person", t: "상담 대상", v: "영주권 유무 관계없이 모든 사업자" },
      ],
      formTitle: "상담 신청서",
      formSub: "1분이면 충분합니다.",
      steps: ["필요 자금", "사업체 정보", "연락처"],
      amountQ: "필요하신 금액",
      amounts: ["$5만 미만", "$5만 – $50만", "$50만 – $200만", "$200만 이상"],
      purposeQ: "자금 용도",
      purposes: ["운영자금", "기존 대출 정리", "확장 · 리모델링", "부동산 관련", "기타"],
      industry: "업종",
      industryPh: "예: 식당, 의류 도매",
      years: "사업 기간",
      yearsOpts: ["1년 미만", "1 – 3년", "3 – 5년", "5년 이상"],
      credit: "크레딧 점수",
      creditOpts: ["680점 이상", "540 – 679점", "540점 미만", "잘 모름"],
      equity: "부동산 에퀴티",
      equityOpts: ["있음", "없음"],
      state: "사업체 위치(주)",
      states: ["California", "New York", "New Jersey", "Georgia", "Texas", "Washington", "Virginia", "Illinois", "기타 주"],
      name: "성함",
      phone: "연락처",
      email: "이메일 (선택)",
      time: "통화 편한 시간",
      times: ["오전", "오후", "저녁"],
      consent: "상담을 위해 Vineyard Consulting이 입력하신 번호로 전화·문자 연락하는 데 동의합니다. 문자는 언제든 STOP으로 수신 거부하실 수 있습니다.",
      consentNote: "입력하신 정보는 상담에만 사용하며, 신청만으로 크레딧 조회를 하지 않습니다. 개인정보처리방침 (오픈 시 게시)",
      prefilled: "30초 융자 찾기에서 고르신 내용을 미리 채워 두었습니다.",
      next: "다음",
      back: "이전",
      submit: "상담 신청하기",
      doneTitle: "상담 신청이 접수되었습니다",
      doneBody: "시안에서는 전송되지 않습니다. 실제 홈페이지에서는 대표님 이메일로 바로 전달됩니다.",
      again: "새로 작성",
    },
    footer: {
      about: "1997년부터 한인 사업체 운영자금을 돕는 융자 컨설팅 회사",
      cols: { programs: "융자 프로그램", info: "안내", contact: "연락처" },
      area: "미 전 지역 · 필요시 사업체 방문",
      notices: [
        "이자·기간·금액은 사업체의 매상, 신용기록, 서류(Tax)에 따라 다르며 심사(O.A.C) 후 확정됩니다.",
        "Vineyard Consulting Service, Inc.는 대출기관이 아닌 융자 컨설팅 회사입니다.",
        "California Financing Law License No. (기재 예정)",
      ],
      copy: "© 2026 Vineyard Consulting Service, Inc. All rights reserved.",
      privacy: "개인정보처리방침 (오픈 시 게시)",
    },
  },
  en: {
    brandSub: "CONSULTING SERVICE, INC.",
    brandTag: "BUSINESS LOAN CONSULTING",
    nav: { home: "Home", programs: "Loan Programs", cannabis: "Cannabis Financing", about: "About", blog: "Blog", contact: "Get Started" },
    call: "Call Now",
    apply: "Get Started",
    more: "Learn more",
    less: "Close",
    hero: {
      eyebrow: "SINCE 1997 · BUSINESS WORKING CAPITAL",
      title: ["Turned down by the bank", "over taxes or credit?"],
      body: "Real estate equity or steady sales? There is a way.",
      chips: ["No green card required", "All 50 states", "On-site visits"],
    },
    finder: {
      title: "30-second loan finder",
      qs: [
        { q: "How much do you need?", opts: ["Under $50K", "$50K – $500K", "$500K – $2M", "$2M or more"] },
        { q: "Your credit score?", opts: ["680 or higher", "540 – 679", "Below 540", "Not sure"] },
        { q: "Which fits you best?", opts: ["I have real estate equity", "I want to combine loans", "I need cash fast", "Cannabis business"] },
      ],
      back: "Back",
      resultTitle: "PROGRAMS TO DISCUSS",
      lowCredit: "Below 540? A short-term or equity loan may still work.",
      note: "Final terms set on approval (O.A.C)",
      restart: "Start over",
    },
    stats: [
      { n: "Since 1997", l: "Serving our community" },
      { n: "$10K – $20M", l: "Loan amounts" },
      { n: "2 days", l: "Term loan pre-approval" },
      { n: "50 states", l: "Nationwide" },
    ],
    pains: {
      eyebrow: "WHO WE HELP",
      title: "Did the bank say no because of…",
      items: [
        { icon: "doc", t: "Low reported income", d: "Equity and sales considered", to: "equity" },
        { icon: "gauge", t: "Credit score", d: "From 540 · short-term: all credit", to: "quick" },
        { icon: "layers", t: "Too many loans", d: "Combine them into one", to: "term" },
        { icon: "bolt", t: "Need cash fast", d: "Pre-approval in 2 days", to: "quick" },
        { icon: "person", t: "No green card", d: "Not required", to: "contact" },
        { icon: "leaf", t: "Cannabis business", d: "Financed nationwide", to: "cannabis" },
      ],
    },
    programsSec: {
      eyebrow: "LOAN PROGRAMS",
      title: "Loan programs",
      termsLabel: "KEY TERMS",
      cannabisCta: "Cannabis financing",
    },
    programs: {
      credit: {
        tag: "Credit 680+",
        name: "Line of Credit · Term Loan",
        for: "For businesses with good credit",
        terms: [["Rate", "From 6.75% per year"], ["Term", "Up to 5 years"], ["Type", "Credit line / Term loan"]],
        more: [["Credit", "680 or higher"], ["Payments", "Monthly"]],
        detail: ["Credit line: draw when needed and pay interest only on what you use.", "Term loan: monthly payments for up to 5 years."],
      },
      quick: {
        tag: "Credit 540+",
        name: "Fast Working Capital",
        for: "Cash for payroll, inventory or rent, right now",
        terms: [["Amount", "$10,000 – $10,000,000"], ["Term", "Up to 2 years"], ["Area", "Nationwide"]],
        more: [["Credit", "540+ · short-term: all credit"]],
        detail: ["Credit scores from 540; short-term loans consider every credit profile.", "Use it for payroll, inventory, rent, equipment and more."],
      },
      term: {
        tag: "3 · 5 · 7 · 10 years",
        name: "Business Term Loan",
        for: "One long-term loan that combines the ones you have",
        terms: [["Rate", "Prime + 2.25% – 12.95% APR"], ["Amount", "$20,000 – $20,000,000"], ["Pre-approval", "Simple docs · 2 days"]],
        more: [["Term", "3 · 5 · 7 · 10 years · monthly"]],
        detail: ["Combine factoring, SBA and 1st/2nd/3rd-position loans into one consolidation loan with one monthly payment.", "Loans from Korean-American banks or any other bank can be combined."],
      },
      equity: {
        tag: "1 – 3 year loan",
        name: "Real Estate Equity Loan",
        for: "A 1 – 3 year commercial loan backed by real estate equity",
        terms: [["Amount", "$2,000,000 – $20,000,000"], ["Term", "1 – 3 years"], ["Funding", "About 7 days"]],
        more: [["For", "Declined over taxes or credit"]],
        detail: ["A private loan for owners with real estate equity who were declined over tax returns or credit.", "Funding in about 7 days (O.A.C)."],
      },
      cannabis: {
        tag: "Nationwide",
        name: "Cannabis Dispensary Financing",
        for: "Working capital for dispensaries, nationwide",
        terms: [["Industry", "Cannabis dispensary"], ["Area", "Nationwide"], ["Terms", "O.A.C"]],
        more: [],
        detail: [],
      },
    },
    process: {
      eyebrow: "HOW IT WORKS",
      title: "It starts with one phone call",
      steps: [
        { t: "Call us", d: "In Korean or English" },
        { t: "Simple paperwork", d: "Tax returns · bank statements" },
        { t: "Lender match", d: "On-site visits when needed" },
        { t: "Approval & funding", d: "Term loan pre-approval in 2 days" },
      ],
    },
    aboutT: {
      eyebrow: "PAUL LEE · LOAN CONSULTANT",
      title: ["Since 1997,", "honest help for our community"],
      points: ["Korean-language service, start to finish", "We compare terms across lenders", "On-site visits with the bank officer"],
      role: "Loan Consultant · Vineyard Consulting",
      more: "About us",
    },
    industries: {
      eyebrow: "INDUSTRIES",
      title: "Most businesses in our community",
      photos: [
        { id: P.restaurant, t: "Restaurants · Cafés" },
        { id: P.market, t: "Markets · Liquor" },
        { id: P.apparel, t: "Apparel · Wholesale" },
        { id: P.construction, t: "Construction · Real estate" },
      ],
      list: ["Dry cleaners", "Beauty · Nail", "Gas stations · Motels", "Medical clinics", "Logistics · Trucking", "Cannabis dispensaries"],
    },
    reviews: {
      eyebrow: "CLIENT STORIES (SAMPLE)",
      title: "From business owners",
      items: [
        { q: "Declined over my tax returns, I got funding through my building's equity.", who: "(Sample) Restaurant · Garden Grove, CA" },
        { q: "Three scattered loans, now one monthly payment.", who: "(Sample) Apparel wholesale · Los Angeles, CA" },
        { q: "No green card, but they guided me kindly in Korean.", who: "(Sample) Beauty supply · Duluth, GA" },
      ],
      note: "Sample reviews, to be replaced with real ones.",
    },
    faq: {
      eyebrow: "FAQ",
      title: "Frequently asked questions",
      items: [
        { q: "Can I get a loan without a green card?", a: "Yes. Every business owner can apply, green card or not (O.A.C)." },
        { q: "Can I apply with a low credit score?", a: "Working capital starts at 540; short-term loans consider every credit profile." },
        { q: "What documents do I need?", a: "Usually tax returns and business bank statements. It varies by program, so call us." },
        { q: "How fast can I get funded?", a: "Term loans pre-approve in about two days; 1 – 3 year loans fund in about 7 days (O.A.C)." },
        { q: "I'm outside California. Can you help?", a: "Yes, we work in all 50 states." },
        { q: "What does O.A.C mean?", a: "On Approved Credit: amount, rate and term are set by the lender's review." },
      ],
    },
    cta: {
      title: "Call us first, and we'll explain everything in detail",
    },
    homeBlog: { eyebrow: "NEWS", title: "Latest news", all: "View all posts" },
    close: "Close",
    pauseVideo: "Pause video",
    playVideo: "Play video",
    showAll: "Show all",
    otherIndustries: "Other industries",
    programsPage: {
      eyebrow: "LOAN PROGRAMS",
      title: "Loan Programs",
      lead: "The Line of Credit or Term Loan that fits your business",
      jump: "Jump to",
      compare: {
        eyebrow: "BANK vs VINEYARD",
        title: "Did your bank say no?",
        cols: ["Situation", "Typical bank", "Vineyard"],
        rows: [
          ["Low reported income", "Often declined", "Sales & equity considered"],
          ["Credit 540 – 679", "Hard to approve", "Working capital available"],
          ["No green card", "Strict conditions", "Not required"],
          ["Several loans", "Paid separately", "Combined into one"],
          ["Time to a decision", "Often slow", "Pre-approval in 2 days"],
          ["Cannabis industry", "Most won't", "Nationwide"],
        ],
      },
      noticeTitle: "Please note",
    },
    cannabisPage: {
      eyebrow: "CANNABIS DISPENSARY INDUSTRY",
      title: "Cannabis Dispensary Financing",
      lead: "An industry most banks avoid, financed nationwide (O.A.C)",
      whyEyebrow: "WHY VINEYARD",
      whyTitle: "For dispensary owners the bank turned away",
      whyBody: "We connect you with lenders who serve this industry.",
      whyMore: "Why do banks say no?",
      whyDetail: "Because of federal rules, many banks won't work with cannabis businesses, so even strong sales may not get you working capital.",
      usesTitle: "When you need funds for",
      uses: [
        { icon: "box", t: "Inventory" },
        { icon: "store", t: "Expansion · Remodeling" },
        { icon: "shield", t: "Equipment · Security" },
        { icon: "users", t: "Payroll · Operating costs" },
        { icon: "refresh", t: "Refinancing costly debt" },
      ],
      checkTitle: "What we review (sample)",
      check: ["State cannabis license", "Time in business and monthly revenue", "Business and owner credit history", "Real estate or equipment collateral"],
      checkNote: "For businesses licensed in their state.",
    },
    aboutPage: {
      eyebrow: "ABOUT US",
      title: "About Us",
      lead: "Helping Korean-American businesses since 1997",
      greetEyebrow: "GREETING (SAMPLE)",
      greetTitle: "Hello, I'm Paul Lee",
      greet: "Since 1997 I have helped business owners turned down by their bank over tax returns or credit. Don't worry about it alone: give me a call first.",
      greetMore: "Read more",
      greetRest: [
        "When your sales, real estate equity and documents are well organized, there is often a way.",
        "I find the lender that fits your business and, when needed, visit you together with the bank officer.",
      ],
      sign: "Loan Consultant, Vineyard Consulting Service, Inc.",
      valuesEyebrow: "OUR WAY",
      valuesTitle: "How we work",
      values: [
        { icon: "shield", t: "Honesty", d: "Trust built since 1997" },
        { icon: "building", t: "We come to you", d: "Visits with the bank officer" },
        { icon: "compare", t: "We compare", d: "Korean-American banks and other lenders" },
        { icon: "chat", t: "Everyone welcome", d: "Any credit, green card or not" },
      ],
      verse: "Blessed is the nation whose God is the LORD; and the people whom he hath chosen for his own inheritance.",
      verseRef: "Psalm 33:12",
      companyTitle: "Company",
      company: [
        ["Company", "Vineyard Consulting Service, Inc."],
        ["Consultant", "Paul Lee"],
        ["Phone", PHONE],
        ["Email", EMAIL],
        ["Service area", "All 50 states · on-site visits"],
        ["License", "California Financing Law License No. (to be added)"],
      ],
    },
    blogPage: {
      eyebrow: "BLOG",
      title: "Blog",
      lead: "Financing news and client stories",
      sample: "Sample posts",
      all: "All",
      cats: { guide: "Loan guides", story: "Client stories", cannabis: "Cannabis", news: "News" },
      read: "Read more",
      back: "All posts",
      more: "More posts",
      askTitle: "Could my business qualify?",
      askBody: "Call us first, and we'll explain everything in detail.",
      posts: [
        {
          id: "new-website",
          cat: "news",
          date: "2026-12-15",
          photo: "handshake",
          t: "Vineyard Consulting has a new website",
          ex: "Use the 30-second loan finder and the request form to get help faster.",
          body: [
            "Vineyard Consulting, serving Korean-American businesses since 1997, has launched a new website.",
            "Start with the 30-second loan finder on the home page to see which programs fit your business. Leave a request and Paul Lee will contact you personally.",
            "We will keep posting financing news and client stories on this blog.",
          ],
        },
        {
          id: "low-tax-income",
          cat: "guide",
          date: "2026-12-08",
          photo: "owner",
          t: "Low reported income: can you still get working capital?",
          ex: "The most common reason banks say no, and how sales or real estate equity can open a path.",
          body: [
            "The most common reason Korean-American businesses are turned down is that reported income on their tax returns is lower than their real sales.",
            "In that case the answer is a lender that looks at steady sales or real estate equity instead of reported income.",
            "Having recent bank statements and basic business documents ready speeds things up. Final terms are subject to approval (O.A.C).",
          ],
        },
        {
          id: "restaurant-story",
          cat: "story",
          date: "2026-12-01",
          photo: "restaurant",
          t: "An LA restaurant, turned down by its bank, funds its remodel (sample)",
          ex: "How a restaurant declined over reported income got funding through a sales-based program.",
          body: [
            "The owner of a long-running LA restaurant needed funds to remodel the kitchen, but the bank said no because of reported income.",
            "On the first call we reviewed monthly sales and time in business, then connected the owner with a lender that underwrites on sales.",
            "After the documents were organized and submitted, the owner received a pre-approval and started the remodel on schedule.",
          ],
        },
        {
          id: "cannabis-funding",
          cat: "cannabis",
          date: "2026-11-20",
          photo: "cannabis",
          t: "Cannabis dispensaries: where to find funding when banks say no",
          ex: "Even in an industry banks avoid, there are lenders that specialize in it.",
          body: [
            "Because of federal regulation, many banks avoid cannabis businesses. That is why good sales alone often don't bring working capital.",
            "There are lenders that work with this industry. We start by reviewing your state license, time in business and monthly revenue.",
            "Funds can go to inventory, store expansion, security equipment or paying off high-interest debt.",
          ],
        },
        {
          id: "consolidation",
          cat: "guide",
          date: "2026-11-08",
          photo: "signing",
          t: "What changes when you combine several loans into one?",
          ex: "Turning loans with different due dates and rates into a single Term Loan.",
          body: [
            "Loans spread across several lenders come with different due dates and rates, which makes them hard to manage and raises the monthly outflow.",
            "Consolidating into one Term Loan means one payment, and depending on terms, a lower monthly burden.",
            "Write down your current loans and balances before you call; it speeds up the consultation.",
          ],
        },
        {
          id: "documents",
          cat: "guide",
          date: "2026-10-25",
          photo: "meeting",
          t: "Documents to have ready before you call",
          ex: "Preparing these in advance shortens the time from consultation to pre-approval.",
          body: [
            "Business registration (business license, EIN), recent bank statements and your latest tax returns.",
            "If you are applying with real estate equity, have the property documents at hand as well.",
            "Missing some? That's fine. Call us first and we'll tell you what to start with.",
          ],
        },
      ],
    },
    contactPage: {
      eyebrow: "GET STARTED",
      title: "Get Started",
      lead: "Call us first, and we'll explain everything in detail",
      callTitle: "The fastest way is a phone call",
      callBody: "Talk to us in Korean or English.",
      info: [
        { icon: "mail", t: "Email", v: EMAIL },
        { icon: "pin", t: "Service area", v: "All 50 states · on-site visits" },
        { icon: "person", t: "Who can apply", v: "Every business owner, green card or not" },
      ],
      formTitle: "Consultation request",
      formSub: "Takes about a minute.",
      steps: ["Funding", "Business", "Contact"],
      amountQ: "Amount needed",
      amounts: ["Under $50K", "$50K – $500K", "$500K – $2M", "$2M or more"],
      purposeQ: "Use of funds",
      purposes: ["Working capital", "Combine loans", "Expansion", "Real estate", "Other"],
      industry: "Industry",
      industryPh: "e.g. restaurant, apparel wholesale",
      years: "Time in business",
      yearsOpts: ["Under 1 yr", "1 – 3 yrs", "3 – 5 yrs", "5+ yrs"],
      credit: "Credit score",
      creditOpts: ["680+", "540 – 679", "Below 540", "Not sure"],
      equity: "Real estate equity",
      equityOpts: ["Yes", "No"],
      state: "Business state",
      states: ["California", "New York", "New Jersey", "Georgia", "Texas", "Washington", "Virginia", "Illinois", "Other"],
      name: "Name",
      phone: "Phone",
      email: "Email (optional)",
      time: "Best time to call",
      times: ["Morning", "Afternoon", "Evening"],
      consent: "I agree that Vineyard Consulting may call or text me at this number about my request. Reply STOP to opt out of texts at any time.",
      consentNote: "Your information is used only for your consultation, and submitting does not pull your credit. Privacy Policy (posted at launch)",
      prefilled: "We filled in your answers from the 30-second loan finder.",
      next: "Next",
      back: "Back",
      submit: "Send request",
      doneTitle: "Your request has been received",
      doneBody: "Nothing is sent from this mockup. On the live site, requests go straight to Paul Lee's email.",
      again: "Start a new request",
    },
    footer: {
      about: "Loan consulting for Korean-American businesses since 1997.",
      cols: { programs: "Loan Programs", info: "Information", contact: "Contact" },
      area: "All 50 states · on-site visits",
      notices: [
        "Rates, terms and amounts vary with your sales, credit history and tax documents, and are final only upon approval (O.A.C).",
        "Vineyard Consulting Service, Inc. is a loan consulting company, not a lender.",
        "California Financing Law License No. (to be added)",
      ],
      copy: "© 2026 Vineyard Consulting Service, Inc. All rights reserved.",
      privacy: "Privacy Policy (posted at launch)",
    },
  },
};

export default function VineyardConsulting() {
  const [lang, setLang] = useState<Lang>("ko");
  const [page, setPage] = useState<Page>("home");
  // Open blog post (by id); any navigation, including the 블로그 menu itself, returns to the post list.
  const [post, setPost] = useState<string | null>(null);
  // Finder answers (option indexes), carried into the request form so nothing is asked twice.
  const [quiz, setQuiz] = useState<number[] | null>(null);
  // Phones: the header slides away while reading down and returns on any scroll up, so only the bottom
  // call bar stays fixed. Desktop keeps it pinned.
  const [hideHeader, setHideHeader] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setHideHeader(y > last && y > 160);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const nav = useMobileNav<HTMLElement>();
  const c = copy[lang];

  const go = (p: Page, anchor?: string) => {
    setPage(p);
    setPost(null);
    nav.setOpen(false);
    if (anchor) {
      // Wait for the new page to render, then bring the section under the sticky headers.
      window.setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const pages = ["home", "programs", "cannabis", "about", "blog", "contact"] as const;
  const openPost = (id: string) => {
    setPage("blog");
    setPost(id);
    nav.setOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    // Line breaks: headings and short labels are balanced; body text avoids a lone word on its last line.
    <div
      className="min-h-screen break-keep bg-white font-sans [&_:is(h1,h2,h3,blockquote,summary,dt,dd,figcaption)]:[text-wrap:balance] [&_:is(p,li)]:[text-wrap:pretty]"
      style={{ color: INK }}
    >
      {/* Header */}
      <header
        className={`sticky top-[44px] z-40 border-b border-slate-200 bg-white/95 backdrop-blur transition-transform duration-300 ${
          hideHeader && !nav.open ? "max-lg:-translate-y-full" : ""
        }`}
        ref={nav.ref}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-6">
          <button onClick={() => go("home")} className="flex min-w-0 items-center gap-2.5 text-left">
            <Logo />
            <span className="min-w-0">
              <span className="block whitespace-nowrap text-[17px] font-extrabold leading-none tracking-[0.16em] sm:text-[19px]">VINEYARD</span>
              <span
                className={`mt-1 block whitespace-nowrap font-semibold text-slate-500 ${lang === "ko" ? "text-[11px] tracking-[0.04em] sm:text-[12px]" : "text-[8.5px] tracking-[0.1em] sm:text-[10px] sm:tracking-[0.2em]"}`}
              >
                {c.brandTag}
              </span>
            </span>
          </button>
          <nav className="hidden items-center gap-5 lg:flex xl:gap-7">
            {pages.map((p) => (
              <button
                key={p}
                onClick={() => go(p)}
                className={`text-[15px] transition ${page === p ? "font-bold" : "font-medium text-slate-600 hover:text-[#0e2a22]"}`}
                style={page === p ? { color: FOREST } : undefined}
              >
                {c.nav[p]}
              </button>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2.5">
            <LangToggle lang={lang} setLang={setLang} />
            <a
              href={PHONE_HREF}
              className="hidden items-center gap-2 rounded-lg px-4 py-2.5 text-[15px] font-extrabold sm:inline-flex"
              style={{ background: GOLD, color: INK }}
            >
              <Icon name="phone" size={16} /> {PHONE}
            </a>
            <button className="p-2 lg:hidden" aria-label="menu" onClick={() => nav.setOpen(!nav.open)}>
              <MenuIcon open={nav.open} size={22} />
            </button>
          </div>
        </div>
        {nav.open && (
          <div className="border-t border-slate-200 bg-white px-6 py-3 lg:hidden">
            {pages.map((p) => (
              <button
                key={p}
                onClick={() => go(p)}
                className={`block w-full border-b border-slate-100 py-3.5 text-left text-[17px] ${page === p ? "font-bold" : "font-medium"}`}
                style={page === p ? { color: FOREST } : undefined}
              >
                {c.nav[p]}
              </button>
            ))}
            <a href={PHONE_HREF} className="mt-3 flex items-center justify-center gap-2 rounded-lg py-3.5 text-[17px] font-extrabold" style={{ background: GOLD, color: INK }}>
              <Icon name="phone" size={18} /> {PHONE}
            </a>
          </div>
        )}
      </header>

      {/* Mobile menu backdrop: a tap outside the open menu closes it and is swallowed. */}
      {nav.open && (
        <div
          aria-hidden
          className="fixed inset-0 z-30 bg-black/45 lg:hidden"
          onTouchStart={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => nav.setOpen(false)}
        />
      )}

      {page === "home" && <Home lang={lang} go={go} onQuiz={setQuiz} openPost={openPost} />}
      {page === "programs" && <Programs lang={lang} go={go} />}
      {page === "cannabis" && <Cannabis lang={lang} go={go} />}
      {page === "about" && <About lang={lang} go={go} />}
      {page === "blog" && <Blog lang={lang} go={go} post={post} openPost={openPost} />}
      {page === "contact" && <Contact lang={lang} go={go} quiz={quiz} />}

      <Footer lang={lang} go={go} />

      {/* Mobile sticky action bar: calling comes first for this client. */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 grid grid-cols-[1.4fr_1fr] border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden ${
          nav.open ? "hidden" : ""
        }`}
      >
        <a href={PHONE_HREF} className="flex items-center justify-center gap-2 py-3.5 text-[16px] font-extrabold" style={{ background: GOLD, color: INK }}>
          <Icon name="phone" size={17} /> {c.call}
        </a>
        <button onClick={() => go("contact")} className="py-3.5 text-center text-[16px] font-bold text-white" style={{ background: FOREST }}>
          {c.apply}
        </button>
      </div>
    </div>
  );
}

/* ---------- building blocks ---------- */

function Logo({ light }: { light?: boolean }) {
  const grape = light ? GOLD : FOREST;
  const leaf = light ? "#8fc19c" : GOLD;
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden className="shrink-0">
      <rect x="0.5" y="0.5" width="39" height="39" rx="10" fill={light ? "rgba(255,255,255,.07)" : LEAF} />
      <path d="M20 7.5v5" stroke={grape} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M20.6 10.2c2.4-3.9 7.8-4.6 9.9-2.6-2.4 3.5-6.9 4.3-9.9 2.6z" fill={leaf} />
      {[
        [14, 16],
        [20, 16],
        [26, 16],
        [17, 21.5],
        [23, 21.5],
        [20, 27],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3.1" fill={grape} />
      ))}
    </svg>
  );
}

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" className="shrink-0" aria-hidden>
      <path d={ICONS[name]} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LangToggle({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="flex rounded-full border border-slate-300 p-0.5 text-xs font-semibold">
      {(["ko", "en"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          // The pseudo-element stretches the tap area to 44px tall without changing the pill's look.
          className={`relative rounded-full px-2.5 py-1 after:absolute after:inset-x-0 after:-inset-y-2.5 after:content-[''] ${lang === l ? "text-white" : "text-slate-500"}`}
          style={lang === l ? { background: FOREST } : undefined}
        >
          {l === "ko" ? "한국어" : "EN"}
        </button>
      ))}
    </div>
  );
}

// Hero background video, desktop only. Phones never load it: the hero there is covered by an 87% overlay
// anyway, and "reduce motion" keeps the photo. Pexels License clip 8293500 (free commercial use).
function useHeroVideo(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setOn(wide.matches && !calm.matches);
    update();
    wide.addEventListener("change", update);
    calm.addEventListener("change", update);
    return () => {
      wide.removeEventListener("change", update);
      calm.removeEventListener("change", update);
    };
  }, []);
  return on;
}

function HeroVideo({ lang }: { lang: Lang }) {
  const c = copy[lang];
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  };
  return (
    <>
      <video
        ref={ref}
        className="absolute inset-0 h-full w-full object-cover"
        src="/videos/vineyard/loan.mp4"
        poster="/videos/vineyard/loan.jpg"
        autoPlay
        muted
        loop
        playsInline
        aria-hidden
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
      />
      <button
        onClick={toggle}
        aria-label={paused ? c.playVideo : c.pauseVideo}
        className="absolute bottom-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white/90 backdrop-blur transition hover:bg-black/55"
      >
        {paused ? (
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M3 1.5v11l9.5-5.5z" fill="currentColor" /></svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M3 1.5h3v11H3zM8 1.5h3v11H8z" fill="currentColor" /></svg>
        )}
      </button>
    </>
  );
}

function Photo({ id, alt = "", className = "", sizes = "100vw", priority }: { id: string; alt?: string; className?: string; sizes?: string; priority?: boolean }) {
  return (
    <div className={`${className.includes("absolute") ? "" : "relative "}overflow-hidden ${className}`}>
      <Image src={img(id)} alt={alt} fill sizes={sizes} className="object-cover" priority={priority} />
    </div>
  );
}

// Fold-away extra explanation: a short "+ 자세히 보기" line that opens in place. Native <details>, so it works
// without JavaScript and with the keyboard. Named group so it never reacts to an outer group or details.
function More({ label, lang, children }: { label?: string; lang: Lang; children: ReactNode }) {
  const c = copy[lang];
  return (
    <details className="group/more">
      <summary
        className="inline-flex cursor-pointer list-none items-center gap-2 rounded-lg py-2.5 text-[15px] font-bold [&::-webkit-details-marker]:hidden"
        style={{ color: FOREST }}
      >
        <span
          className="flex h-6 w-6 items-center justify-center rounded-full border text-[16px] leading-none transition group-open/more:rotate-45"
          style={{ borderColor: "rgba(29,74,58,.3)" }}
          aria-hidden
        >
          +
        </span>
        {/* A named toggle keeps its name when open, so two open toggles stay tellable apart. */}
        {label ? (
          label
        ) : (
          <>
            <span className="group-open/more:hidden">{c.more}</span>
            <span className="hidden group-open/more:inline">{c.less}</span>
          </>
        )}
      </summary>
      <div className="mt-3 text-[15px] leading-relaxed text-slate-600 [text-wrap:pretty]">{children}</div>
    </details>
  );
}

function SectionHead({ eyebrow, title, lead, center, light }: { eyebrow: string; title: ReactNode; lead?: string; center?: boolean; light?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      <div className="text-[12px] font-bold tracking-[0.22em]" style={{ color: light ? GOLD : GOLD_DK }}>
        {eyebrow}
      </div>
      <h2 className={`mt-3 text-[28px] font-extrabold leading-snug tracking-tight sm:text-[36px] ${light ? "text-white" : ""}`}>{title}</h2>
      {/* Supporting line: tablet and up only, phones get the headline alone. */}
      {lead && <p className={`mt-4 text-[16px] leading-relaxed max-sm:hidden sm:text-[17px] ${light ? "text-white/75" : "text-slate-600"}`}>{lead}</p>}
    </div>
  );
}

// `desktopOnly`: phones already have the fixed call bar, so repeating the number mid-page only adds length.
function CallButton({ big, full, desktopOnly }: { big?: boolean; full?: boolean; desktopOnly?: boolean }) {
  return (
    <a
      href={PHONE_HREF}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-extrabold transition hover:brightness-105 ${
        big ? "px-7 py-4 text-[19px] sm:text-[20px]" : "px-6 py-3.5 text-[17px]"
      } ${full ? "w-full sm:w-auto" : ""} ${desktopOnly ? "max-sm:hidden" : ""}`}
      style={{ background: GOLD, color: INK }}
    >
      <Icon name="phone" size={big ? 20 : 18} /> {PHONE}
    </a>
  );
}

// Lists of cards: on phones one row that swipes sideways (the next card peeks in); from `sm` the grid in `grid`.
function Rail({ grid, item = "w-[84%]", children }: { grid: string; item?: string; children: ReactNode[] }) {
  return (
    <div
      className={`-mx-6 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-6 px-6 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:snap-none sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden ${grid}`}
    >
      {children.map((child, i) => (
        <div key={i} className={`${item} shrink-0 snap-start sm:w-auto [&>*]:h-full`}>
          {child}
        </div>
      ))}
    </div>
  );
}

function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: LEAF, color: FOREST }}>
      {children}
    </span>
  );
}

function PageHero({ eyebrow, title, lead, photo }: { eyebrow: string; title: string; lead: string; photo: string }) {
  return (
    <section className="relative overflow-hidden" style={{ background: INK }}>
      <Photo id={photo} className="absolute inset-0 opacity-45" priority />
      <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${INK} 15%, rgba(14,42,34,.55))` }} />
      <div className="relative mx-auto max-w-7xl px-6 py-12 sm:py-24">
        <div className="text-[12px] font-bold tracking-[0.22em]" style={{ color: GOLD }}>
          {eyebrow}
        </div>
        <h1 className="mt-3 text-[34px] font-extrabold tracking-tight text-white sm:text-[48px]">{title}</h1>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-white/80 ![text-wrap:balance] sm:text-[19px]">{lead}</p>
      </div>
    </section>
  );
}

/* ---------- home sections ---------- */

// Which programs the 30-second finder suggests, from [amount, credit, situation] answer indexes.
function matchPrograms([amount, credit, situation]: number[]): ProgramKey[] {
  if (situation === 3) return ["cannabis"];
  const byCredit: ProgramKey = credit === 0 ? "credit" : "quick";
  let list: ProgramKey[];
  if (situation === 0) list = amount === 3 ? ["equity", "term"] : ["term", byCredit];
  else if (situation === 1) list = ["term", byCredit];
  else list = credit === 0 ? ["quick", "credit"] : ["quick", "term"];
  return Array.from(new Set(list)).slice(0, 2);
}

// lendio.com-style eligibility finder, sized to sit in the hero.
function Finder({ lang, go, onQuiz }: SectionProps & QuizProps) {
  const c = copy[lang];
  const f = c.finder;
  const [ans, setAns] = useState<number[]>([]);
  const step = ans.length;
  const done = step >= f.qs.length;
  const results = done ? matchPrograms(ans) : [];

  return (
    <div className="rounded-2xl bg-white p-6 shadow-[0_30px_70px_-25px_rgba(0,0,0,.55)] sm:p-7" style={{ color: INK }}>
      <div className="flex items-start justify-between gap-3">
        <div className="text-[19px] font-extrabold">{f.title}</div>
        {!done && <div className="shrink-0 text-[13px] font-semibold text-slate-400">{step + 1} / {f.qs.length}</div>}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-1.5" aria-hidden>
        {f.qs.map((_, i) => (
          <span key={i} className="h-1.5 rounded-full transition-colors" style={{ background: i < step ? FOREST : "#e2e8f0" }} />
        ))}
      </div>

      {!done ? (
        <div key={step}>
          <div className="mt-5 text-[19px] font-bold">{f.qs[step].q}</div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {f.qs[step].opts.map((o, i) => (
              <button
                key={o}
                onClick={() => {
                  const next = [...ans, i];
                  setAns(next);
                  if (next.length === f.qs.length) onQuiz(next);
                }}
                className="min-h-[58px] rounded-xl border-2 border-slate-200 px-3 py-3 text-[15px] font-semibold leading-snug transition hover:border-[#1d4a3a] hover:bg-[#e7efe9]"
              >
                {o}
              </button>
            ))}
          </div>
          {step > 0 && (
            <button onClick={() => setAns(ans.slice(0, -1))} className="-ml-2 mt-1 px-2 py-3 text-[14px] font-semibold text-slate-500 hover:text-slate-800">
              {f.back}
            </button>
          )}
        </div>
      ) : (
        <div>
          <div className="mt-5 text-[12px] font-bold tracking-[0.16em]" style={{ color: GOLD_DK }}>
            {f.resultTitle}
          </div>
          <div className="mt-3 space-y-2.5">
            {results.map((k) => {
              const p = c.programs[k];
              return (
                <button
                  key={k}
                  onClick={() => (k === "cannabis" ? go("cannabis") : go("programs", `program-${k}`))}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border-2 border-slate-200 px-4 py-3.5 text-left transition hover:border-[#1d4a3a]"
                >
                  <span>
                    <span className="block text-[16px] font-bold">{p.name}</span>
                    <span className="mt-0.5 block text-[13px] text-slate-500">
                      {p.terms[0][0]} {p.terms[0][1]} · {p.terms[1][1]}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {ans[1] === 2 && <p className="mt-3 rounded-lg bg-amber-50 px-3.5 py-2.5 text-[13px] leading-relaxed text-amber-900">{f.lowCredit}</p>}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <a href={PHONE_HREF} className="flex items-center justify-center gap-1.5 rounded-xl py-3.5 text-[15px] font-extrabold" style={{ background: GOLD, color: INK }}>
              <Icon name="phone" size={16} /> {c.call}
            </a>
            <button onClick={() => go("contact")} className="rounded-xl py-3.5 text-[15px] font-bold text-white" style={{ background: FOREST }}>
              {c.apply}
            </button>
          </div>
          <div className="mt-3 flex items-start justify-between gap-3 text-[12px] text-slate-500">
            <span>{f.note}</span>
            <button onClick={() => setAns([])} className="-my-3 -mr-2 shrink-0 px-2 py-3 font-semibold underline">
              {f.restart}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Hero({ lang, go, onQuiz }: SectionProps & QuizProps) {
  const c = copy[lang];
  const h = c.hero;
  // Below lg the finder opens as a bottom sheet, so it is always seen whole instead of cut by the fold.
  const [sheet, setSheet] = useState(false);
  const video = useHeroVideo();
  useEffect(() => {
    if (!sheet) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [sheet]);
  return (
    <section className="relative overflow-hidden lg:flex lg:flex-1 lg:items-center" style={{ background: INK }}>
      <div className="absolute inset-0 lg:left-[38%]">
        <Photo id={P.owner} className="absolute inset-0" priority sizes="(min-width:1024px) 62vw, 100vw" />
        {video && <HeroVideo lang={lang} />}
      </div>
      <div className="absolute inset-0 lg:hidden" style={{ background: "rgba(14,42,34,.87)" }} />
      <div
        className="absolute inset-0 hidden lg:block"
        style={{ background: `linear-gradient(90deg, ${INK} 0%, ${INK} 38%, rgba(14,42,34,.78) 55%, rgba(14,42,34,.35) 100%)` }}
      />
      <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-6 pb-10 pt-8 sm:gap-10 sm:py-20 lg:w-full lg:grid-cols-[1.12fr_.88fr] lg:gap-14 lg:py-10">
        <div>
          <div className="text-[12px] font-bold tracking-[0.22em] sm:text-[13px]" style={{ color: GOLD }}>
            {h.eyebrow}
          </div>
          <h1 className="mt-4 text-[33px] font-extrabold leading-[1.25] tracking-tight text-white sm:text-[48px] 2xl:text-[58px]">
            {h.title[0]}
            <br />
            <span style={{ color: GOLD }}>{h.title[1]}</span>
          </h1>
          <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-white/85 ![text-wrap:balance] sm:text-[19px] 2xl:text-[21px]">{h.body}</p>
          <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row">
            <CallButton big full />
            <button
              onClick={() => setSheet(true)}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/40 px-6 py-4 text-[17px] font-bold text-white transition hover:bg-white/10 lg:hidden"
            >
              <Icon name="gauge" size={19} /> {c.finder.title}
            </button>
          </div>
          <ul className="mt-5 flex sm:mt-8 flex-wrap gap-x-5 gap-y-2.5 text-[15px] text-white/85">
            {h.chips.map((x) => (
              <li key={x} className="flex items-center gap-1.5">
                <span style={{ color: GOLD }}>
                  <Icon name="check" size={16} />
                </span>
                {x}
              </li>
            ))}
          </ul>
        </div>
        <div id="finder" className="hidden scroll-mt-36 lg:block">
          <Finder lang={lang} go={go} onQuiz={onQuiz} />
        </div>
      </div>

      {sheet && (
        <div className="fixed inset-0 z-[60] flex items-end lg:hidden" role="dialog" aria-modal="true" aria-label={c.finder.title}>
          <button aria-label={c.close} className="absolute inset-0 cursor-default bg-black/55" onClick={() => setSheet(false)} />
          <div className="relative w-full px-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
            <div className="mb-2 flex justify-end">
              <button
                onClick={() => setSheet(false)}
                aria-label={c.close}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[26px] font-light leading-none shadow"
              >
                ×
              </button>
            </div>
            <Finder lang={lang} go={go} onQuiz={onQuiz} />
          </div>
        </div>
      )}
    </section>
  );
}

function Stats({ lang }: { lang: Lang }) {
  return (
    <section className="border-b border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-2 px-4 lg:grid-cols-4 lg:divide-x lg:divide-slate-200">
        {copy[lang].stats.map((s) => (
          <div key={s.n} className="px-2 py-7 text-center lg:py-9">
            <div className="text-[22px] font-extrabold tracking-tight sm:text-[30px]" style={{ color: FOREST }}>
              {s.n}
            </div>
            <div className="mt-1 text-[13px] text-slate-500 sm:text-[14px]">{s.l}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Pains({ lang, go }: SectionProps) {
  const s = copy[lang].pains;
  const goTo = (to: string) => (to === "cannabis" ? go("cannabis") : to === "contact" ? go("contact") : go("programs", `program-${to}`));
  return (
    <section className="py-16 sm:py-24" style={{ background: CREAM }}>
      <div className="mx-auto max-w-7xl px-6">
        <SectionHead center eyebrow={s.eyebrow} title={s.title} />
        <div className="mt-8 grid gap-2.5 sm:mt-10 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
          {s.items.map((x) => (
            <button
              key={x.t}
              onClick={() => goTo(x.to)}
              className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-lg sm:px-5 sm:py-5"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12" style={{ background: LEAF, color: FOREST }}>
                <Icon name={x.icon as IconName} size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-extrabold">{x.t}</span>
                <span className="mt-0.5 block text-[14px] text-slate-500 max-sm:hidden">{x.d}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

// crestmontcapital.com-style card: who it is for, then a key-terms panel.
function ProgramCard({ k, lang, go }: SectionProps & { k: ProgramKey }) {
  const c = copy[lang];
  const p = c.programs[k];
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-lg">
      <div>
        <Tag>{p.tag}</Tag>
      </div>
      <h3 className="mt-4 text-[20px] font-extrabold leading-snug">{p.name}</h3>
      <div className="mt-4 rounded-xl p-4" style={{ background: CREAM }}>
        <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.14em]" style={{ color: GOLD_DK }}>
          <span>{c.programsSec.termsLabel}</span>
          <span>O.A.C</span>
        </div>
        <dl className="mt-3 space-y-2 text-[14px]">
          {p.terms.map(([a, b]) => (
            <div key={a} className="flex justify-between gap-3">
              <dt className="shrink-0 text-slate-500">{a}</dt>
              <dd className="text-right font-bold">{b}</dd>
            </div>
          ))}
        </dl>
      </div>
      <button onClick={() => go("programs", `program-${k}`)} className="mt-auto pt-5 text-left text-[15px] font-bold" style={{ color: FOREST }}>
        {c.more}
      </button>
    </div>
  );
}

function CannabisBanner({ lang, go }: SectionProps) {
  const c = copy[lang];
  const p = c.programs.cannabis;
  return (
    <div className="relative overflow-hidden rounded-2xl" style={{ background: INK }}>
      <div className="absolute inset-y-0 right-0 hidden w-[46%] md:block">
        <Photo id={P.cannabis} className="absolute inset-0" sizes="46vw" />
        <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${INK}, rgba(14,42,34,.15))` }} />
      </div>
      <div className="relative flex flex-col gap-6 p-7 sm:p-10 md:max-w-[62%]">
        <div>
          <div className="text-[12px] font-bold tracking-[0.22em]" style={{ color: GOLD }}>
            CANNABIS DISPENSARY INDUSTRY
          </div>
          <h3 className="mt-3 text-[24px] font-extrabold text-white sm:text-[30px]">{p.name}</h3>
          <p className="mt-2 text-[16px] leading-relaxed text-white/80 max-sm:hidden">{p.for}</p>
        </div>
        <button onClick={() => go("cannabis")} className="self-start rounded-xl px-6 py-3.5 text-[16px] font-bold" style={{ background: GOLD, color: INK }}>
          {c.programsSec.cannabisCta}
        </button>
      </div>
    </div>
  );
}

function ProgramsSection({ lang, go }: SectionProps) {
  const s = copy[lang].programsSec;
  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHead eyebrow={s.eyebrow} title={s.title} />
        <div className="mt-8 sm:mt-10">
          <Rail grid="sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
            {HOME_PROGRAMS.map((k) => (
              <ProgramCard key={k} k={k} lang={lang} go={go} />
            ))}
          </Rail>
        </div>
        <div className="mt-5">
          <CannabisBanner lang={lang} go={go} />
        </div>
      </div>
    </section>
  );
}

function Process({ lang }: { lang: Lang }) {
  const s = copy[lang].process;
  return (
    <section className="py-16 sm:py-24" style={{ background: INK }}>
      <div className="mx-auto max-w-7xl px-6">
        <SectionHead light center eyebrow={s.eyebrow} title={s.title} />
        <ol className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 lg:grid-cols-4">
          {s.steps.map((x, i) => (
            <li key={x.t} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
              <div className="text-[28px] font-extrabold leading-none sm:text-[32px]" style={{ color: GOLD }}>
                0{i + 1}
              </div>
              <div className="mt-3 text-[17px] font-bold text-white sm:text-[19px]">{x.t}</div>
              <p className="mt-1 text-[14px] text-white/65 max-sm:hidden sm:text-[15px]">{x.d}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex justify-center max-sm:hidden">
          <CallButton big full />
        </div>
      </div>
    </section>
  );
}

function AboutTeaser({ lang, go }: SectionProps) {
  const s = copy[lang].aboutT;
  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-6 sm:gap-14 lg:grid-cols-2">
        <div className="relative pb-6">
          <Photo id={P.profile} className="aspect-[16/10] w-full rounded-2xl sm:aspect-[5/4] lg:aspect-[4/5]" sizes="(min-width:1024px) 50vw, 100vw" />
          <div className="absolute bottom-0 left-5 right-5 rounded-xl bg-white p-5 shadow-xl sm:left-auto sm:right-6 sm:w-72">
            <div className="text-[12px] font-bold tracking-[0.2em]" style={{ color: GOLD_DK }}>
              SINCE 1997
            </div>
            <div className="mt-1 text-[20px] font-extrabold">Paul Lee</div>
            <div className="text-[14px] text-slate-500">{s.role}</div>
          </div>
        </div>
        <div>
          <SectionHead
            eyebrow={s.eyebrow}
            title={
              <>
                {s.title[0]}
                <br />
                {s.title[1]}
              </>
            }
          />
          <ul className="mt-7 space-y-3 max-sm:hidden">
            {s.points.map((x) => (
              <li key={x} className="flex items-center gap-3 text-[16px] font-semibold">
                <span className="flex h-7 w-7 items-center justify-center rounded-full" style={{ background: LEAF, color: FOREST }}>
                  <Icon name="check" size={15} />
                </span>
                {x}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row">
            <CallButton full desktopOnly />
            <button onClick={() => go("about")} className="rounded-xl border-2 px-6 py-3.5 text-[16px] font-bold" style={{ borderColor: FOREST, color: FOREST }}>
              {s.more}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Industries({ lang }: { lang: Lang }) {
  const s = copy[lang].industries;
  return (
    <section className="py-16 sm:py-24" style={{ background: CREAM }}>
      <div className="mx-auto max-w-7xl px-6">
        <SectionHead center eyebrow={s.eyebrow} title={s.title} />
        <div className="mt-8 sm:mt-10">
          <Rail grid="sm:grid-cols-2 sm:gap-4 lg:grid-cols-4" item="w-[62%]">
            {s.photos.map((x) => (
              <div key={x.t} className="relative aspect-[4/3] overflow-hidden rounded-xl">
                <Photo id={x.id} className="absolute inset-0" sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 62vw" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <div className="absolute bottom-3 left-4 right-3 text-[15px] font-bold text-white sm:text-[17px]">{x.t}</div>
              </div>
            ))}
          </Rail>
        </div>
        {/* Plain text, not pills: these are not links, so they should not look tappable. Folded on phones. */}
        <p className="mx-auto mt-6 max-w-3xl text-center text-[15px] leading-relaxed text-slate-600 max-sm:hidden">{s.list.join(" · ")}</p>
        <div className="mt-4 sm:hidden">
          <More lang={lang} label={copy[lang].otherIndustries}>
            {s.list.join(" · ")}
          </More>
        </div>
      </div>
    </section>
  );
}

function Reviews({ lang }: { lang: Lang }) {
  const s = copy[lang].reviews;
  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHead center eyebrow={s.eyebrow} title={s.title} />
        <div className="mt-8 sm:mt-10">
          <Rail grid="sm:gap-4 md:grid-cols-3">
          {s.items.map((x) => (
            <figure key={x.who} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className={`${serif} -mb-2 text-[32px] leading-none sm:mb-0 sm:text-[40px]`} style={{ color: GOLD }} aria-hidden>
                &ldquo;
              </div>
              <blockquote className="mt-1 text-[16px] font-semibold leading-relaxed">{x.q}</blockquote>
              <figcaption className="mt-auto pt-3 text-[13px] text-slate-500 sm:pt-4">{x.who}</figcaption>
            </figure>
          ))}
          </Rail>
        </div>
        <p className="mt-5 text-center text-[13px] text-slate-400">{s.note}</p>
      </div>
    </section>
  );
}

function Faq({ lang, tone = "cream" }: { lang: Lang; tone?: "cream" | "white" }) {
  const s = copy[lang].faq;
  return (
    <section className="py-16 sm:py-24" style={{ background: tone === "cream" ? CREAM : "#fff" }}>
      <div className="mx-auto max-w-3xl px-6">
        <SectionHead center eyebrow={s.eyebrow} title={s.title} />
        <div className="mt-10 space-y-3">
          {s.items.map((x) => (
            <details key={x.q} className="group rounded-xl border border-slate-200 bg-white">
              {/* Padding lives on the summary so the whole row, not just the text line, is the tap target. */}
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[16px] font-bold sm:px-6 sm:text-[17px] [&::-webkit-details-marker]:hidden">
                {x.q}
                <span className="shrink-0 text-2xl font-light leading-none transition group-open:rotate-45" style={{ color: FOREST }} aria-hidden>
                  +
                </span>
              </summary>
              <p className="-mt-1 px-5 pb-4 text-[15px] leading-relaxed text-slate-600 sm:px-6 sm:text-[16px]">{x.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// Closing call to action: the flyer's handwritten P.S. ("일차적으로 전화 주시면…") as the headline.
function ClosingCta({ lang, go }: SectionProps) {
  const c = copy[lang];
  return (
    <section className="relative overflow-hidden">
      <Photo id={P.la} className="absolute inset-0" />
      <div className="absolute inset-0" style={{ background: "rgba(14,42,34,.86)" }} />
      <div className="relative mx-auto max-w-4xl px-6 py-16 text-center sm:py-24">
        <div className={`${serif} text-[24px] italic`} style={{ color: GOLD }}>
          P.S.
        </div>
        <h2 className="mt-3 text-[27px] font-extrabold leading-snug text-white sm:text-[40px]">{c.cta.title}</h2>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <CallButton big full />
          <button onClick={() => go("contact")} className="w-full rounded-xl border border-white/50 px-8 py-4 text-[17px] font-bold text-white transition hover:bg-white/10 sm:w-auto">
            {c.apply}
          </button>
        </div>
        <a href={`mailto:${EMAIL}`} className="mt-5 inline-block text-[14px] text-white/60 hover:text-white max-sm:hidden">
          {EMAIL}
        </a>
      </div>
    </section>
  );
}

function Home({ lang, go, onQuiz, openPost }: SectionProps & QuizProps & { openPost: (id: string) => void }) {
  return (
    <>
      {/* Desktop: hero + stats fill the first screen exactly. 112px = 44px preview banner + 68px sticky header. */}
      <div className="lg:flex lg:min-h-[calc(100svh-112px)] lg:flex-col">
        <Hero lang={lang} go={go} onQuiz={onQuiz} />
        <Stats lang={lang} />
      </div>
      <Pains lang={lang} go={go} />
      <ProgramsSection lang={lang} go={go} />
      <Process lang={lang} />
      <AboutTeaser lang={lang} go={go} />
      <Industries lang={lang} />
      <Reviews lang={lang} />
      <RecentPosts lang={lang} go={go} openPost={openPost} />
      <Faq lang={lang} tone="white" />
      <ClosingCta lang={lang} go={go} />
    </>
  );
}

/* ---------- inner pages ---------- */

function Notices({ lang }: { lang: Lang }) {
  const c = copy[lang];
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-6 py-4 sm:px-8">
      <More lang={lang} label={c.programsPage.noticeTitle}>
        <ol className="list-decimal space-y-2 pl-5 text-[14px]">
          {c.footer.notices.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
      </More>
    </div>
  );
}

function Programs({ lang, go }: SectionProps) {
  const c = copy[lang];
  const pp = c.programsPage;
  const cmp = pp.compare;
  // Phones show the first three comparison rows; the rest open on request.
  const [allRows, setAllRows] = useState(false);
  return (
    <>
      <PageHero eyebrow={pp.eyebrow} title={pp.title} lead={pp.lead} photo={P.signing} />

      {/* Jump links */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-6 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <span className="hidden shrink-0 self-center pr-2 text-[13px] font-semibold text-slate-400 sm:block">{pp.jump}</span>
          {HOME_PROGRAMS.map((k) => (
            <button
              key={k}
              onClick={() => document.getElementById(`program-${k}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className="shrink-0 rounded-full border border-slate-300 px-4 py-2 text-[14px] font-semibold hover:border-[#1d4a3a]"
            >
              {c.programs[k].name}
            </button>
          ))}
          <button onClick={() => go("cannabis")} className="shrink-0 rounded-full border border-slate-300 px-4 py-2 text-[14px] font-semibold hover:border-[#1d4a3a]">
            Cannabis
          </button>
        </div>
      </div>

      {HOME_PROGRAMS.map((k, i) => {
        const p = c.programs[k];
        return (
          <section key={k} id={`program-${k}`} className="scroll-mt-32 border-b border-slate-200 py-10 sm:py-20" style={i % 2 ? { background: CREAM } : undefined}>
            <div className="mx-auto grid max-w-7xl items-start gap-5 px-6 sm:gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
              <div>
                <Tag>{p.tag}</Tag>
                <h2 className="mt-4 text-[28px] font-extrabold tracking-tight sm:text-[36px]">{p.name}</h2>
                <p className="mt-3 text-[17px] text-slate-600 max-sm:hidden">{p.for}</p>
                {p.detail.length > 0 && (
                  <div className="mt-2 sm:mt-4">
                    <More lang={lang}>
                      <p className="mb-2 sm:hidden">{p.for}</p>
                      <ul className="space-y-2">
                        {p.detail.map((x) => (
                          <li key={x} className="flex gap-2.5">
                            <span className="mt-1" style={{ color: FOREST }}>
                              <Icon name="check" size={15} />
                            </span>
                            {x}
                          </li>
                        ))}
                      </ul>
                    </More>
                  </div>
                )}
                <div className="mt-7 flex flex-col gap-3 max-sm:hidden sm:flex-row">
                  <CallButton full />
                  <button onClick={() => go("contact")} className="rounded-xl px-6 py-3.5 text-[16px] font-bold text-white" style={{ background: FOREST }}>
                    {c.apply}
                  </button>
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_20px_50px_-30px_rgba(14,42,34,.35)] sm:p-8">
                <div className="flex items-center justify-between text-[12px] font-bold tracking-[0.16em]" style={{ color: GOLD_DK }}>
                  <span>{c.programsSec.termsLabel}</span>
                  <span>O.A.C</span>
                </div>
                <dl className="mt-4 divide-y divide-slate-200">
                  {[...p.terms, ...p.more].map(([a, b]) => (
                    <div key={a} className="flex justify-between gap-4 py-3.5 text-[16px]">
                      <dt className="shrink-0 text-slate-500">{a}</dt>
                      <dd className="text-right font-extrabold">{b}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </section>
        );
      })}

      <section className="mx-auto max-w-7xl px-6 py-14 sm:py-20">
        <CannabisBanner lang={lang} go={go} />
      </section>

      {/* nationalbusinesscapital.com-style comparison table */}
      <section className="py-16 sm:py-24" style={{ background: CREAM }}>
        <div className="mx-auto max-w-5xl px-6">
          <SectionHead center eyebrow={cmp.eyebrow} title={cmp.title} />
          <div className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="hidden grid-cols-[1.1fr_1fr_1.15fr] text-[14px] font-bold sm:grid">
              <div className="px-6 py-4 text-slate-500">{cmp.cols[0]}</div>
              <div className="bg-slate-100 px-6 py-4 text-slate-500">{cmp.cols[1]}</div>
              <div className="px-6 py-4 text-white" style={{ background: FOREST }}>
                {cmp.cols[2]}
              </div>
            </div>
            {cmp.rows.map(([sit, bank, us], i) => (
              <div
                key={sit}
                className={`grid border-t border-slate-200 first:border-t-0 sm:grid-cols-[1.1fr_1fr_1.15fr] sm:first:border-t ${i >= 3 && !allRows ? "max-sm:hidden" : ""}`}
              >
                <div className="px-5 pt-4 text-[16px] font-bold sm:px-6 sm:py-4">{sit}</div>
                <div className="px-5 py-1.5 text-[14px] text-slate-500 sm:bg-slate-50 sm:px-6 sm:py-4 sm:text-[15px]">
                  <span className="font-semibold sm:hidden">{cmp.cols[1]} · </span>
                  {bank}
                </div>
                <div className="flex items-start gap-2 px-5 pb-4 text-[15px] font-bold sm:px-6 sm:py-4" style={{ color: FOREST }}>
                  <span className="mt-0.5">
                    <Icon name="check" size={16} />
                  </span>
                  {us}
                </div>
              </div>
            ))}
            {!allRows && (
              <button onClick={() => setAllRows(true)} className="w-full border-t border-slate-200 py-3.5 text-[15px] font-bold sm:hidden" style={{ color: FOREST }}>
                {c.showAll} (+{cmp.rows.length - 3})
              </button>
            )}
          </div>
          <div className="mt-8">
            <Notices lang={lang} />
          </div>
        </div>
      </section>

      <ClosingCta lang={lang} go={go} />
    </>
  );
}

function Cannabis({ lang, go }: SectionProps) {
  const c = copy[lang];
  const s = c.cannabisPage;
  const p = c.programs.cannabis;
  return (
    <>
      <PageHero eyebrow={s.eyebrow} title={s.title} lead={s.lead} photo={P.cannabis} />

      <section className="py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-start gap-8 px-6 sm:gap-12 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <SectionHead eyebrow={s.whyEyebrow} title={s.whyTitle} lead={s.whyBody} />
            <div className="mt-5 space-y-1">
              <More lang={lang} label={s.whyMore}>
                {s.whyDetail}
              </More>
              <More lang={lang} label={s.checkTitle}>
                <ol className="space-y-2">
                  {s.check.map((x, i) => (
                    <li key={x} className="flex items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-extrabold" style={{ background: GOLD, color: INK }}>
                        {i + 1}
                      </span>
                      {x}
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-[13px] text-slate-500">{s.checkNote}</p>
              </More>
            </div>
            <div className="mt-8 flex flex-col gap-3 max-sm:hidden sm:flex-row">
              <CallButton full />
              <button onClick={() => go("contact")} className="rounded-xl px-6 py-3.5 text-[16px] font-bold text-white" style={{ background: FOREST }}>
                {c.apply}
              </button>
            </div>
          </div>
          <div className="rounded-2xl p-6 sm:p-8" style={{ background: INK }}>
            <div className="flex items-center justify-between text-[12px] font-bold tracking-[0.16em]" style={{ color: GOLD }}>
              <span>{c.programsSec.termsLabel}</span>
              <span>O.A.C</span>
            </div>
            <dl className="mt-4 divide-y divide-white/10">
              {p.terms.map(([a, b]) => (
                <div key={a} className="flex justify-between gap-4 py-3.5 text-[16px]">
                  <dt className="text-white/60">{a}</dt>
                  <dd className="text-right font-extrabold text-white">{b}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24" style={{ background: CREAM }}>
        <div className="mx-auto max-w-7xl px-6">
          <SectionHead center eyebrow="USE OF FUNDS" title={s.usesTitle} />
          <div className="mt-8 sm:mt-10">
            <Rail grid="sm:grid-cols-2 sm:gap-4 lg:grid-cols-5" item="w-[42%]">
              {s.uses.map((x) => (
                <div
                  key={x.t}
                  className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-6 text-center sm:flex-row sm:gap-4 sm:px-5 sm:py-4 sm:text-left lg:flex-col lg:gap-4 lg:px-4 lg:py-7 lg:text-center"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl" style={{ background: LEAF, color: FOREST }}>
                    <Icon name={x.icon as IconName} size={24} />
                  </span>
                  <span className="text-[15px] font-bold [text-wrap:balance] sm:text-[16px]">{x.t.replace(" · ", "\u00a0· ")}</span>
                </div>
              ))}
            </Rail>
          </div>
        </div>
      </section>

      <ClosingCta lang={lang} go={go} />
    </>
  );
}

function About({ lang, go }: SectionProps) {
  const c = copy[lang];
  const s = c.aboutPage;
  return (
    <>
      <PageHero eyebrow={s.eyebrow} title={s.title} lead={s.lead} photo={P.meeting} />

      <section className="mx-auto grid max-w-7xl gap-8 px-6 py-12 sm:gap-14 sm:py-24 lg:grid-cols-[.85fr_1.15fr]">
        <div className="relative pb-6">
          <Photo id={P.profile} className="aspect-[4/3] w-full rounded-2xl sm:aspect-[4/5]" sizes="(min-width:1024px) 40vw, 100vw" />
          <div className="absolute bottom-0 left-5 right-5 rounded-xl bg-white p-5 shadow-xl">
            <div className="text-[20px] font-extrabold">Paul Lee</div>
            <div className="text-[14px] text-slate-500">{c.aboutT.role}</div>
            <a href={PHONE_HREF} className="mt-2 inline-flex items-center gap-1.5 text-[15px] font-bold" style={{ color: FOREST }}>
              <Icon name="phone" size={15} /> {PHONE}
            </a>
          </div>
        </div>
        <div>
          <SectionHead eyebrow={s.greetEyebrow} title={s.greetTitle} />
          <p className="mt-5 text-[17px] leading-[1.85] text-slate-700">{s.greet}</p>
          <div className="mt-4">
            <More lang={lang} label={s.greetMore}>
              {s.greetRest.map((x) => (
                <p key={x} className="mt-2 first:mt-0 text-[16px] leading-[1.85]">
                  {x}
                </p>
              ))}
            </More>
          </div>
          <div className="mt-8 border-t border-slate-200 pt-6">
            <div className="text-[14px] text-slate-500">{s.sign}</div>
            <div className={`${serif} mt-1 text-[26px] font-semibold italic`} style={{ color: FOREST }}>
              Paul Lee
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24" style={{ background: CREAM }}>
        <div className="mx-auto max-w-7xl px-6">
          <SectionHead center eyebrow={s.valuesEyebrow} title={s.valuesTitle} />
          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-4 lg:grid-cols-4">
            {s.values.map((x) => (
              <div key={x.t} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl" style={{ background: LEAF, color: FOREST }}>
                  <Icon name={x.icon as IconName} size={24} />
                </span>
                <div className="mt-4 text-[17px] font-extrabold sm:mt-5 sm:text-[19px]">{x.t}</div>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600 max-sm:hidden">{x.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Psalm 33:12 from the flyer's masthead, given its own quiet band. */}
      <section className="relative overflow-hidden">
        <Photo id={P.field} className="absolute inset-0" />
        <div className="absolute inset-0" style={{ background: "rgba(14,42,34,.82)" }} />
        <figure className="relative mx-auto max-w-3xl px-6 py-20 text-center sm:py-28">
          <div className="flex justify-center">
            <Logo light />
          </div>
          <blockquote className={`${serif} mt-6 text-[22px] font-semibold leading-relaxed text-white sm:text-[30px]`}>&ldquo;{s.verse}&rdquo;</blockquote>
          <figcaption className="mt-5 text-[15px] font-semibold tracking-wider" style={{ color: GOLD }}>
            {s.verseRef}
          </figcaption>
        </figure>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
        <SectionHead center eyebrow="COMPANY" title={s.companyTitle} />
        <dl className="mt-10 divide-y divide-slate-200 border-y border-slate-200">
          {s.company.map(([a, b]) => (
            <div key={a} className="grid grid-cols-[110px_1fr] gap-4 py-4 text-[16px] sm:grid-cols-[150px_1fr]">
              <dt className="font-bold text-slate-500">{a}</dt>
              <dd className="font-semibold">{b}</dd>
            </div>
          ))}
        </dl>
      </section>

      <ClosingCta lang={lang} go={go} />
    </>
  );
}

/* ---------- home: recent posts ---------- */

// Home: the three newest blog posts. Phones show two so the section stays short.
function RecentPosts({ lang, go, openPost }: SectionProps & { openPost: (id: string) => void }) {
  const c = copy[lang];
  const s = c.homeBlog;
  const posts = [...c.blogPage.posts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  return (
    <section className="py-16 sm:py-24" style={{ background: CREAM }}>
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <SectionHead eyebrow={s.eyebrow} title={s.title} />
          <button
            onClick={() => go("blog")}
            className="rounded-xl border-2 px-5 py-3 text-[15px] font-bold transition hover:bg-white"
            style={{ borderColor: FOREST, color: FOREST }}
          >
            {s.all}
          </button>
        </div>
        <div className="mt-8 sm:mt-10">
          <Rail grid="sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {posts.map((p) => (
              <PostCard key={p.id} p={p} lang={lang} onOpen={openPost} />
            ))}
          </Rail>
        </div>
      </div>
    </section>
  );
}

/* ---------- blog ---------- */

type Post = (typeof copy)["ko"]["blogPage"]["posts"][number];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Fixed formatting (no toLocaleDateString) so the server render and the browser agree.
function postDate(iso: string, lang: Lang) {
  const [y, m, d] = iso.split("-");
  return lang === "ko" ? `${y}.${m}.${d}` : `${MONTHS[Number(m) - 1]} ${Number(d)}, ${y}`;
}

function PostMeta({ p, lang }: { p: Post; lang: Lang }) {
  const s = copy[lang].blogPage;
  return (
    <span className="flex flex-wrap items-center gap-3">
      <Tag>{s.cats[p.cat as BlogCat]}</Tag>
      <span className="text-[13px] font-semibold text-slate-400">{postDate(p.date, lang)}</span>
    </span>
  );
}

function PostCard({ p, lang, onOpen, featured }: { p: Post; lang: Lang; onOpen: (id: string) => void; featured?: boolean }) {
  const s = copy[lang].blogPage;
  return (
    <button
      onClick={() => onOpen(p.id)}
      className={`group grid h-full w-full overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition hover:-translate-y-0.5 hover:shadow-lg ${
        featured ? "lg:grid-cols-[1.15fr_1fr]" : ""
      }`}
    >
      <Photo
        id={P[p.photo as keyof typeof P]}
        className={featured ? "aspect-[16/10] w-full lg:aspect-auto lg:h-full lg:min-h-[340px]" : "aspect-[16/10] w-full"}
        sizes={featured ? "(min-width:1024px) 55vw, 100vw" : "(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"}
      />
      <span className={`flex flex-col ${featured ? "p-7 sm:p-10 lg:justify-center" : "p-6"}`}>
        <PostMeta p={p} lang={lang} />
        <span className={`mt-4 block font-extrabold leading-snug [text-wrap:balance] ${featured ? "text-[22px] sm:text-[30px]" : "text-[18px] sm:text-[19px]"}`}>{p.t}</span>
        <span className={`mt-3 block leading-relaxed text-slate-600 max-sm:hidden ${featured ? "text-[16px] sm:text-[17px]" : "text-[15px]"}`}>{p.ex}</span>
        <span className="mt-5 inline-flex items-center gap-1.5 text-[15px] font-bold" style={{ color: FOREST }}>
          {s.read}
        </span>
      </span>
    </button>
  );
}

function Blog({ lang, go, post, openPost }: SectionProps & { post: string | null; openPost: (id: string) => void }) {
  const s = copy[lang].blogPage;
  const [cat, setCat] = useState<BlogCat | "all">("all");
  const open = post ? s.posts.find((p) => p.id === post) : undefined;
  if (open) return <BlogPost p={open} lang={lang} go={go} openPost={openPost} />;

  const list = s.posts.filter((p) => cat === "all" || p.cat === cat);
  const [first, ...rest] = list;
  const cats = ["all", ...(Object.keys(s.cats) as BlogCat[])] as const;

  return (
    <>
      <PageHero eyebrow={s.eyebrow} title={s.title} lead={s.lead} photo={P.field} />
      <section className="py-14 sm:py-20" style={{ background: CREAM }}>
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="-mx-6 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
              {cats.map((k) => (
                <button
                  key={k}
                  onClick={() => setCat(k)}
                  className={`shrink-0 rounded-full border px-4 py-2 text-[14px] font-semibold transition ${cat === k ? "text-white" : "bg-white hover:border-[#1d4a3a]"}`}
                  style={cat === k ? { background: FOREST, borderColor: FOREST } : { borderColor: "#cbd5e1" }}
                >
                  {k === "all" ? s.all : s.cats[k]}
                </button>
              ))}
            </div>
            <span className="text-[13px] font-semibold text-slate-400 max-sm:hidden">({s.sample})</span>
          </div>

          {first && (
            <div className="mt-8">
              <PostCard p={first} lang={lang} onOpen={openPost} featured />
            </div>
          )}
          {rest.length > 0 && (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((p) => (
                <PostCard key={p.id} p={p} lang={lang} onOpen={openPost} />
              ))}
            </div>
          )}
        </div>
      </section>
      <ClosingCta lang={lang} go={go} />
    </>
  );
}

function BlogPost({ p, lang, go, openPost }: SectionProps & { p: Post; openPost: (id: string) => void }) {
  const c = copy[lang];
  const s = c.blogPage;
  // Two other posts: same category first, then the newest.
  const others = [...s.posts.filter((x) => x.id !== p.id && x.cat === p.cat), ...s.posts.filter((x) => x.id !== p.id && x.cat !== p.cat)].slice(0, 2);
  return (
    <>
      <article className="mx-auto max-w-3xl px-6 pb-16 pt-10 sm:pb-24 sm:pt-14">
        <button onClick={() => go("blog")} className="inline-flex items-center gap-2 text-[15px] font-bold" style={{ color: FOREST }}>
          {s.back}
        </button>
        <div className="mt-8">
          <PostMeta p={p} lang={lang} />
        </div>
        <h1 className="mt-4 text-[28px] font-extrabold leading-snug tracking-tight sm:text-[40px]">{p.t}</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-slate-500 sm:text-[19px]">{p.ex}</p>
        <Photo id={P[p.photo as keyof typeof P]} className="mt-8 aspect-[16/9] w-full rounded-2xl" sizes="(min-width:768px) 720px, 100vw" priority />
        <div className="mt-10 space-y-6">
          {p.body.map((x) => (
            <p key={x} className="text-[17px] leading-[1.9] text-slate-700 sm:text-[18px]">
              {x}
            </p>
          ))}
        </div>

        {/* Author box: every post ends with the phone number, the client's main goal. */}
        <div className="mt-12 rounded-2xl p-7 sm:p-8" style={{ background: INK }}>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-[20px] font-extrabold text-white">{s.askTitle}</div>
              <p className="mt-1.5 text-[15px] text-white/70">{s.askBody}</p>
              <div className="mt-3 text-[14px] text-white/55">Paul Lee · {c.aboutT.role}</div>
            </div>
            <CallButton full />
          </div>
        </div>
      </article>

      <section className="py-14 sm:py-20" style={{ background: CREAM }}>
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="text-[24px] font-extrabold sm:text-[28px]">{s.more}</h2>
          <div className="mt-8">
            <Rail grid="sm:grid-cols-2 sm:gap-5">
              {others.map((x) => (
                <PostCard key={x.id} p={x} lang={lang} onOpen={openPost} />
              ))}
            </Rail>
          </div>
        </div>
      </section>
    </>
  );
}

// unitedcapitalsource.com-style multi-step request form.
// Finder answers → form fields. Finder and form list amounts and credit bands in the same order; the finder's
// "situation" answer maps to equity, purpose or industry.
function prefill(quiz: number[] | null, lang: Lang): Record<string, string> {
  if (!quiz) return {};
  const k = copy[lang].contactPage;
  const [amount, credit, situation] = quiz;
  const v: Record<string, string> = { amount: k.amounts[amount], credit: k.creditOpts[credit] };
  if (situation === 0) v.equity = k.equityOpts[0];
  if (situation === 1) v.purpose = k.purposes[1];
  if (situation === 2) v.purpose = k.purposes[0];
  if (situation === 3) v.industry = "Cannabis Dispensary";
  return v;
}

function RequestForm({ lang, quiz }: { lang: Lang; quiz: number[] | null }) {
  const k = copy[lang].contactPage;
  const [step, setStep] = useState(0);
  const [v, setV] = useState<Record<string, string>>(() => prefill(quiz, lang));
  const set = (key: string, val: string) => setV((prev) => ({ ...prev, [key]: val }));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setStep((s) => s + 1);
  };

  const label = "block text-[15px] font-bold";
  const input = "mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-3.5 text-[16px] outline-none focus:border-[#1d4a3a] focus:ring-2 focus:ring-[#1d4a3a]/15";
  const choice = (name: string, opts: readonly string[], grid: string) => (
    <div className={`mt-2 grid gap-2 ${grid}`}>
      {opts.map((o) => {
        const on = v[name] === o;
        return (
          <button
            type="button"
            key={o}
            aria-pressed={on}
            onClick={() => set(name, o)}
            className={`rounded-lg border-2 px-3 py-3 text-[15px] font-semibold transition ${on ? "text-white" : "border-slate-200 hover:border-slate-400"}`}
            style={on ? { background: FOREST, borderColor: FOREST } : undefined}
          >
            {o}
          </button>
        );
      })}
    </div>
  );

  if (step >= 3) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-[0_20px_50px_-30px_rgba(14,42,34,.35)] sm:p-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full" style={{ background: LEAF, color: FOREST }}>
          <Icon name="check" size={28} />
        </span>
        <h3 className="mt-5 text-[22px] font-extrabold">{k.doneTitle}</h3>
        <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{k.doneBody}</p>
        <button
          onClick={() => {
            setV({});
            setStep(0);
          }}
          className="mt-6 text-[15px] font-bold underline"
          style={{ color: FOREST }}
        >
          {k.again}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_20px_50px_-30px_rgba(14,42,34,.35)] sm:p-8">
      <h2 className="text-[22px] font-extrabold">{k.formTitle}</h2>
      <p className="mt-1 text-[14px] text-slate-500">{k.formSub}</p>

      <ol className="mt-6 grid grid-cols-3 gap-2">
        {k.steps.map((t, i) => (
          <li key={t}>
            <span className="block h-1.5 rounded-full" style={{ background: i <= step ? FOREST : "#e2e8f0" }} />
            <span className={`mt-2 block text-[13px] ${i === step ? "font-bold" : "text-slate-400"}`}>
              {i + 1}. {t}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-7 space-y-6">
        {step === 0 && (
          <>
            {quiz && (
              <p className="flex items-center gap-2 rounded-lg px-4 py-3 text-[14px] font-semibold" style={{ background: LEAF, color: FOREST }}>
                <Icon name="check" size={16} /> {k.prefilled}
              </p>
            )}
            <div>
              <span className={label}>{k.amountQ}</span>
              {choice("amount", k.amounts, "grid-cols-2")}
            </div>
            <div>
              <span className={label}>{k.purposeQ}</span>
              {choice("purpose", k.purposes, "grid-cols-2 sm:grid-cols-3")}
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <label className="block">
              <span className={label}>{k.industry}</span>
              <input className={input} placeholder={k.industryPh} value={v.industry ?? ""} onChange={(e) => set("industry", e.target.value)} />
            </label>
            <div>
              <span className={label}>{k.years}</span>
              {choice("years", k.yearsOpts, "grid-cols-2 sm:grid-cols-4")}
            </div>
            <div>
              <span className={label}>{k.credit}</span>
              {choice("credit", k.creditOpts, "grid-cols-2 sm:grid-cols-4")}
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <span className={label}>{k.equity}</span>
                {choice("equity", k.equityOpts, "grid-cols-2")}
              </div>
              <label className="block">
                <span className={label}>{k.state}</span>
                <select className={input} value={v.state ?? ""} onChange={(e) => set("state", e.target.value)}>
                  <option value="" disabled>
                    —
                  </option>
                  {k.states.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className={label}>{k.name}</span>
                <input required className={input} value={v.name ?? ""} onChange={(e) => set("name", e.target.value)} />
              </label>
              <label className="block">
                <span className={label}>{k.phone}</span>
                <input required type="tel" className={input} value={v.phone ?? ""} onChange={(e) => set("phone", e.target.value)} />
              </label>
            </div>
            <label className="block">
              <span className={label}>{k.email}</span>
              <input type="email" className={input} value={v.email ?? ""} onChange={(e) => set("email", e.target.value)} />
            </label>
            <div>
              <span className={label}>{k.time}</span>
              {choice("time", k.times, "grid-cols-3")}
            </div>
            <div className="rounded-lg px-4 py-3.5" style={{ background: CREAM }}>
              <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-relaxed text-slate-700">
                <input required type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-[#1d4a3a]" />
                <span>{k.consent}</span>
              </label>
              <p className="mt-2 pl-7 text-[12px] leading-relaxed text-slate-500">{k.consentNote}</p>
            </div>
          </>
        )}
      </div>

      <div className="mt-8 flex gap-3">
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)} className="rounded-xl border-2 border-slate-200 px-5 py-3.5 text-[16px] font-bold text-slate-600">
            {k.back}
          </button>
        )}
        <button type="submit" className="flex-1 rounded-xl py-3.5 text-[17px] font-extrabold" style={step === 2 ? { background: GOLD, color: INK } : { background: FOREST, color: "#fff" }}>
          {step === 2 ? k.submit : k.next}
        </button>
      </div>
    </form>
  );
}

function Contact({ lang, quiz }: SectionProps & { quiz: number[] | null }) {
  const k = copy[lang].contactPage;
  return (
    <>
      <PageHero eyebrow={k.eyebrow} title={k.title} lead={k.lead} photo={P.handshake} />
      <section className="mx-auto grid max-w-7xl items-start gap-8 px-6 py-14 sm:py-20 lg:grid-cols-[.85fr_1.15fr] lg:gap-12">
        <div className="space-y-4 lg:sticky lg:top-36">
          <div className="rounded-2xl p-7 sm:p-8" style={{ background: INK }}>
            <div className="text-[12px] font-bold tracking-[0.2em]" style={{ color: GOLD }}>
              CALL
            </div>
            <h2 className="mt-3 text-[24px] font-extrabold text-white">{k.callTitle}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-white/75">{k.callBody}</p>
            <a
              href={PHONE_HREF}
              className="mt-6 flex items-center justify-center gap-2.5 rounded-xl py-4 text-[24px] font-extrabold tracking-tight sm:text-[28px]"
              style={{ background: GOLD, color: INK }}
            >
              <Icon name="phone" size={24} /> {PHONE}
            </a>
            <div className="mt-3 text-center text-[14px] text-white/60">Paul Lee</div>
          </div>
          <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 max-sm:hidden">
            {k.info.map((x) => (
              <li key={x.t} className="flex items-center gap-4 px-6 py-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: LEAF, color: FOREST }}>
                  <Icon name={x.icon as IconName} size={20} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold text-slate-400">{x.t}</span>
                  {x.icon === "mail" ? (
                    <a href={`mailto:${EMAIL}`} className="block truncate text-[16px] font-bold">
                      {x.v}
                    </a>
                  ) : (
                    <span className="block text-[16px] font-bold">{x.v}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="order-first lg:order-none">
          <RequestForm lang={lang} quiz={quiz} />
        </div>
      </section>
      <Faq lang={lang} />
    </>
  );
}

function Footer({ lang, go }: SectionProps) {
  const c = copy[lang];
  const f = c.footer;
  const head = "text-[14px] font-bold text-white sm:text-[15px]";
  const list = "mt-3 space-y-2 text-[13px] sm:mt-5 sm:space-y-2.5 sm:text-sm";
  return (
    // Mobile: bottom padding equals the fixed call/apply bar, so no white gap shows under the footer.
    <footer style={{ background: INK }} className="pb-[calc(52px+env(safe-area-inset-bottom))] text-white/60 sm:pb-0">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-6 py-10 sm:py-16 md:gap-12 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr]">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2.5">
            <Logo light />
            <span>
              <span className="block text-[18px] font-extrabold leading-none tracking-[0.16em] text-white">VINEYARD</span>
              <span className="mt-1 block text-[10px] font-semibold tracking-[0.2em]">{c.brandSub}</span>
            </span>
          </div>
          <p className="mt-6 hidden text-sm leading-relaxed sm:block">{f.about}</p>
        </div>
        {/* Phones: the two link lists fold away; contact stays open below. */}
        <div className="col-span-2 divide-y divide-white/10 border-y border-white/10 sm:hidden">
          {[
            { t: f.cols.programs, links: [...HOME_PROGRAMS.map((k) => ({ l: c.programs[k].name, on: () => go("programs", `program-${k}`) })), { l: c.nav.cannabis, on: () => go("cannabis") }] },
            { t: f.cols.info, links: (["about", "blog", "contact"] as const).map((p) => ({ l: c.nav[p], on: () => go(p) })) },
          ].map((g) => (
            <details key={g.t} className="group/f">
              <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[15px] font-bold text-white [&::-webkit-details-marker]:hidden">
                {g.t}
                <span className="text-xl font-light leading-none transition group-open/f:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <ul className="space-y-1 pb-3 text-[14px]">
                {g.links.map((x) => (
                  <li key={x.l}>
                    <button onClick={x.on} className="w-full py-1.5 text-left hover:text-white">
                      {x.l}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
        <div className="max-sm:hidden">
          <div className={head}>{f.cols.programs}</div>
          <ul className={list}>
            {HOME_PROGRAMS.map((k) => (
              <li key={k}>
                <button onClick={() => go("programs", `program-${k}`)} className="text-left hover:text-white">
                  {c.programs[k].name}
                </button>
              </li>
            ))}
            <li>
              <button onClick={() => go("cannabis")} className="text-left hover:text-white">
                {c.nav.cannabis}
              </button>
            </li>
          </ul>
        </div>
        <div className="max-sm:hidden">
          <div className={head}>{f.cols.info}</div>
          <ul className={list}>
            {(["about", "blog", "contact"] as const).map((p) => (
              <li key={p}>
                <button onClick={() => go(p)} className="text-left hover:text-white">
                  {c.nav[p]}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="col-span-2 sm:border-t sm:border-white/10 sm:pt-6 md:col-span-1 md:border-0 md:pt-0">
          <div className={head}>{f.cols.contact}</div>
          <ul className={list}>
            <li>
              <a href={PHONE_HREF} className="text-[16px] font-bold text-white">
                {PHONE}
              </a>
            </li>
            <li>
              <a href={`mailto:${EMAIL}`} className="hover:text-white">
                {EMAIL}
              </a>
            </li>
            <li>{f.area}</li>
          </ul>
        </div>
      </div>
      {/* lendio.com-style disclosure block: O.A.C terms, "not a lender", licence line. */}
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-6 py-5 text-[11px] leading-relaxed sm:py-6 sm:text-xs">
          <ol className="list-decimal space-y-1.5 pl-4">
            {f.notices.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          <p className="mt-3">
            {f.copy} · {f.privacy}
          </p>
        </div>
      </div>
    </footer>
  );
}
