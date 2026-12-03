"use client";

import Image from "next/image";
import { Noto_Serif_KR } from "next/font/google";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMobileNav } from "@/lib/useMobileNav";
import { MenuIcon } from "@/components/MenuIcon";

// Mockup for 김요한공인회계사 (YOHAN KIM, C.P.A.), Los Angeles.
// Design follows the references the client admired: asnanicpa.com (centered serif hero over a
// city photo, tan pill buttons, sky band with overlapping cards, callback form, services
// breakdown, tan blog cards), sejongllp.com ("Integrity · Trust · Professionalism",
// free-consultation CTA, office block) and ckpcpas.com (industries list, "let's start together").
// Name, address, phone and email come from the public directory listing. Photos are stock
// stand-ins; bio, reviews, industries and the service list are placeholder copy. The CPA
// profile photo deliberately shows no face.

const serifFont = Noto_Serif_KR({ weight: ["400", "600", "700"], subsets: ["latin"], display: "swap" });
const serif = serifFont.className;

type Lang = "ko" | "en";
type Page = "home" | "about" | "services" | "tax" | "contact" | "upload" | "admin";
type ReviewItem = { q: string; a: string; r: string; stars?: number; hidden?: boolean };

// Client document upload is hidden for now (how files reach the CPA is not decided yet).
// The Upload page and its copy stay in the code: set this to true to bring every link back.
const SHOW_UPLOAD = false;

// Online booking on the contact page. Hidden for now ("none"): the page shows only the consultation request form.
// "calendly": a Calendly free-plan embed (Calendly branding, default blue, English UI).
// "custom": a booking screen in the site's own design.
const BOOKING = "none" as "none" | "calendly" | "custom";

const PHONE = "(213) 900-1056";
const PHONE_HREF = "tel:+12139001056";
const EMAIL = "yohan.kim.cpa@outlook.com";
const ADDRESS = "4221 Wilshire Blvd #460-3, Los Angeles, CA 90010";
const MAP_SRC = `https://maps.google.com/maps?q=${encodeURIComponent(ADDRESS)}&output=embed`;

// Palette taken from the references: deep ink, warm tan, pale sky band.
const INK = "#1c2a3a";
const TAN = "#b08d62";
const SKY = "#dde9f0";

const img = (id: string, w = 1600) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;
const P = {
  la: "1580655653885-65763b2597d0", // LA palms at dusk
  hollywood: "1534190760961-74e8c1c5c3da",
  hero: "1454165804606-c3d57bc86b40",
  consult: "1551836022-d5d88e9218df",
  profile: "1507679799987-c73779587ccf", // suit, no face
  handshake: "1521791136064-7986c2920216",
  office: "1497366811353-6870744d04b2",
  office2: "1497366216548-37526070297c",
  meeting: "1600880292203-757bb62b4baf",
  taxForms: "1586486855514-8c633cc6fd38",
  analytics: "1460925895917-afdab827c52f",
  calculator: "1554224154-26032ffc0d07",
  building: "1515263487990-61b07816b324",
  signing: "1450101499163-c8848c66ca85",
  currency: "1580519542036-c47de6196ba5",
  taxDesk: "1554224155-6726b3ff858f",
  savings: "1579621970563-ebec7560ff3e",
  news: "1444653614773-995cb1ef9efa",
};
const serviceImgs = [P.taxForms, P.analytics, P.calculator, P.building, P.signing, P.currency];

const copy = {
  ko: {
    brand: "김요한 공인회계사",
    brandSub: "YOHAN KIM, C.P.A.",
    util: { hours: "월–금 9:00–18:00 · 시즌 중 토요일 예약 상담", portal: "고객 자료 업로드" },
    nav: { home: "홈", about: "회계사 소개", services: "서비스", tax: "세금 정보", contact: "상담 신청" },
    callCta: "전화 상담",
    bookCta: "무료 상담 신청",
    seeServices: "서비스 보기",
    more: "자세히 보기",
    hero: {
      title: ["김요한 공인회계사 세무 · 회계", "Los Angeles Koreatown"],
      sub: "개인 · 소상공인 · 한인 사업자를 위한 공인회계사",
      promise: ["담당자가 바뀌지 않습니다.", "16년 경력 공인회계사가 처음부터 끝까지 직접 맡습니다."],
      body: "LA 윌셔에서 한인 개인과 사업자의 세금을 줄이고, 장부를 바로 세우고, IRS 문제를 해결해 드립니다.",
    },
    intro: {
      eyebrow: "YOHAN KIM CPA · TAX · ACCOUNTING",
      title: "세금 신고만 하는 사무실이 아니라, 1년 내내 함께하는 세무 파트너입니다.",
      points: [
        "세금·회계 현황 점검부터 시작합니다",
        "연간 절세 계획을 세워 드립니다",
        "장부·급여·판매세를 정리하고 관리합니다",
        "S-Corp·LLC 급여 결정과 예정세금을 미리 챙깁니다",
        "IRS·FTB 통지서에 직접 대응합니다",
        "한국 관련 신고(FBAR)까지 함께 확인합니다",
        "한국어와 영어로 쉽게 설명드립니다",
      ],
    },
    band: {
      title: ["LA 한인 개인과 사업자를 위한", "공인회계사 사무실"],
      sub: "윌셔 블러바드 사무실에서 한국어로 상담합니다",
      body: "코리아타운 사무실로 방문하시거나 전화·이메일로 편하게 진행하실 수 있습니다. 첫 상담에서 현재 상황을 듣고, 꼭 필요한 일부터 안내해 드립니다.",
    },
    callback: {
      eyebrow: "전화 상담 요청",
      title: ["정확한 장부,", "앞서가는 세무 조언."],
      name: "성함",
      phone: "연락처",
      email: "이메일",
      submit: "상담 전화 요청",
      note: "입력하신 정보는 상담 외에 사용하지 않습니다.",
      sent: "시안에서는 전송되지 않습니다. 실제 홈페이지에서는 회계사님 이메일로 바로 전달됩니다.",
    },
    breakdownTitle: "서비스 안내",
    homeHero: {
      eyebrow: "INTEGRITY · TRUST · PROFESSIONALISM",
      aboutEyebrow: "ABOUT US · SINCE 2010",
      aboutTitle: "LA 코리아타운의 공인회계사, 김요한입니다",
      aboutBody: "2010년부터 윌셔 블러바드 사무실에서 한인 개인과 사업자의 세금 신고, 회계, 세무 대응을 돕고 있습니다. 첫 상담부터 신고 마무리까지 회계사가 직접 담당하며, 한국어와 영어로 쉽게 설명드립니다.",
      aboutBodyShort: "2010년부터 윌셔 사무실에서 한인 개인·사업자의 세금과 회계를 돕고 있습니다. 회계사가 처음부터 끝까지 직접 담당합니다.",
      aboutMore: "회계사 소개",
      areasEyebrow: "PRACTICE AREAS",
      areasTitle: "주요 업무",
    },
    services: [
      { t: "개인 세금 보고", h: "W-2 · 1099 · 은퇴 소득 신고", d: "직장인, 프리랜서, 은퇴자의 연방·캘리포니아 소득세 신고와 환급을 챙깁니다." },
      { t: "사업자 세금 보고", h: "LLC · S-Corp · 법인 세금", d: "개인사업자 Schedule C부터 1120S 법인 신고까지, 연간 절세 계획과 함께 진행합니다." },
      { t: "장부 · 급여 관리", h: "매달 정확한 장부", d: "장부 정리, 급여(Payroll)와 940·941 신고, 판매세 신고를 대행합니다." },
      { t: "법인 설립 · 유지", h: "사업 형태 선택부터", d: "LLC·법인 설립, 사업 형태 비교, 연례 보고와 주 정부 신고를 도와드립니다." },
      { t: "세무 감사 대응", h: "IRS · FTB 통지서", d: "통지서 내용을 검토하고 감사 대응, 납부 계획 협상까지 직접 진행합니다." },
      { t: "한국 관련 세무", h: "FBAR · FATCA", d: "한국 계좌·소득·재산이 있는 분의 해외금융계좌 신고와 미국 세무를 확인합니다." },
    ],
    values: {
      eyebrow: "INTEGRITY · TRUST · PROFESSIONALISM",
      title: ["세금을 줄이고, 규정을 지키고,", "시간을 아껴 드립니다"],
      items: [
        { t: "회계사 소개", d: "첫 상담부터 신고 마무리까지 김요한 회계사가 직접 담당합니다. 담당자가 바뀌지 않습니다.", go: "about" as Page },
        { t: "세무 · 회계 파트너", d: "장부와 급여를 맡아 관리하고, 1년 내내 절세와 사업 결정에 대해 조언합니다.", go: "services" as Page },
        { t: "무료 상담", d: "지금 상황을 말씀해 주시면 줄일 수 있는 세금과 정리할 일을 무료로 점검해 드립니다.", go: "contact" as Page },
      ],
    },
    industries: {
      eyebrow: "INDUSTRIES",
      title: "이런 업종을 돕습니다",
      items: ["식당 · 요식업", "소매 · 도매", "건설 · 인테리어", "부동산 · 임대", "의료 · 치과", "뷰티 · 서비스업", "전문직 · 프리랜서", "비영리 단체 · 교회"],
    },
    process: {
      eyebrow: "HOW IT WORKS",
      title: "상담부터 신고까지 4단계",
      steps: [
        { t: "무료 상담", d: "전화나 온라인으로 상황을 듣고 필요한 서비스를 안내합니다." },
        { t: "서류 준비", d: "필요한 서류 목록을 보내 드리고, 이메일이나 방문으로 받습니다." },
        { t: "검토 · 절세 계획", d: "회계사가 직접 검토하고 공제와 절세 방법을 설명드립니다." },
        { t: "신고 · 사후 관리", d: "전자 신고 후 결과와 다음 해 준비 사항까지 챙깁니다." },
      ],
    },
    profile: {
      eyebrow: "MEET YOUR CPA",
      name: "김요한 공인회계사",
      role: "Certified Public Accountant",
      quote: "세금은 숫자보다 사람의 사정을 먼저 이해해야 풀립니다. 고객 한 분 한 분의 상황을 끝까지 직접 챙기겠습니다.",
      creds: [
        { k: "자격", v: "California 공인회계사 (CPA, 2009) · IRS 대리권" },
        { k: "학력", v: "회계학 학사 · 세무학 석사 (M.S. in Taxation)" },
        { k: "경력", v: "16년+ 실무 · 미국 회계법인 세무팀 → 2010년 개업" },
        { k: "언어", v: "한국어 · 영어" },
      ],
      more: "약력 전체 보기",
    },
    reviews: {
      eyebrow: "CLIENT REVIEWS",
      title: "고객 후기",
      items: [
        { q: "영어로 설명 듣기 어려웠던 세금 문제를 한국어로 차근차근 설명해 주셔서 처음으로 제 세금 보고서를 이해했습니다.", a: "박지○", r: "개인 고객 · 2025년 4월" },
        { q: "가게 장부와 급여를 맡긴 뒤로 매달 신경 쓸 일이 확 줄었습니다. 마감일도 먼저 연락 주셔서 든든합니다.", a: "이성○", r: "식당 운영 · 2025년 9월" },
        { q: "IRS 통지서를 받고 막막했는데, 무엇이 문제인지 정확히 짚어 주시고 빠르게 정리해 주셨어요.", a: "최동○", r: "자영업 · 2026년 2월" },
      ],
    },
    trust: {
      stats: [
        { n: "16년+", l: "공인회계사 실무 경력" },
        { n: "1,200+", l: "개인 · 사업자 세금 신고" },
        { n: "300+", l: "매년 함께하는 장기 고객" },
        { n: "150+", l: "IRS · FTB 통지서 · 감사 대응" },
      ],
      badgesTitle: "자격 · 소속",
      badges: ["AICPA 회원", "CalCPA 회원", "KASCPA 회원", "IRS 공인 전자신고 (e-file)", "IRS 대리권 (Circular 230)"],
      timelineEyebrow: "CAREER",
      timelineTitle: "걸어온 길",
      timeline: [
        { y: "2006", t: "미국 중견 회계법인 세무팀 입사 · 개인·법인 세무 담당" },
        { y: "2009", t: "California 공인회계사(CPA) 자격 취득" },
        { y: "2010", t: "LA 윌셔 블러바드에 김요한 공인회계사 사무실 개업" },
        { y: "2015", t: "장부 · 급여 관리 서비스 확대, 한인 소상공인 월 관리 시작" },
        { y: "2020", t: "IRS · FTB 통지서와 세무 감사 대응 업무 강화" },
        { y: "2024", t: "한국 관련 세무 (FBAR · FATCA · 한국 재산) 상담 확대" },
      ],
      activitiesEyebrow: "IN THE COMMUNITY",
      activitiesTitle: "한인 사회와 함께합니다",
      activities: [
        { t: "한인 신문 세무 칼럼", d: "매년 세금 보고 시즌, 한인 독자를 위한 세무 칼럼을 연재합니다." },
        { t: "세금 세미나 강연", d: "한인 상공회의소 · 교회 · 단체에서 개인과 사업자 세금 세미나를 엽니다." },
        { t: "무료 세무 상담의 날", d: "매년 4월 신고 마감 전, 한인 커뮤니티 무료 세무 상담에 참여합니다." },
      ],
      reviewsNote: "시안의 후기와 이름은 샘플입니다. 실제 고객 후기로 바꿉니다.",
    },
    blog: {
      eyebrow: "최신 세무 · 회계 소식",
      title: "세무 칼럼",
      body: "세금을 줄이고, 사업을 키우고, 장부를 바로 세우는 방법을 전해 드립니다.",
      items: [
        { t: "2027년 세금 보고 시즌, 미리 챙길 서류 6가지", img: P.taxDesk },
        { t: "LLC와 S-Corp, 우리 가게에는 무엇이 유리할까", img: P.savings },
        { t: "한국 계좌가 있다면 꼭 알아야 할 FBAR 신고", img: P.news },
      ],
      read: "읽어 보기",
    },
    deadlines: { eyebrow: "TAX CALENDAR", title: "다가오는 세금 마감일", more: "전체 세금 달력 보기" },
    cta: { eyebrow: "LET'S START TOGETHER", title: "함께 시작하세요", body: "담당자가 바뀌지 않습니다. 첫 상담부터 신고까지 김요한 회계사가 직접 맡습니다. 첫 상담은 무료입니다." },
    office: { title: "사무실 안내", hours: "영업시간", hoursV: "월–금 9:00–18:00 · 2–4월 토요일 예약 상담" },
    footer: {
      about: "LA 코리아타운 윌셔에 있는 공인회계사 사무실입니다. 한인 개인과 사업자의 세금 신고, 회계, 세무 대응을 한국어와 영어로 돕습니다.",
      cols: { services: "서비스", info: "정보", contact: "연락처" },
      disclaimer: "이 웹사이트의 내용은 일반적인 정보이며 개별 세무 자문이 아닙니다. 구체적인 사항은 상담을 통해 확인하세요.",
      copy: "© 2027 Yohan Kim, CPA. All rights reserved. · 이 페이지는 시안입니다.",
    },
    about: {
      title: "회계사 소개",
      lead: "처음 상담부터 신고 마무리까지, 회계사가 직접 담당합니다.",
      bioTitle: "인사말",
      bio: [
        "안녕하세요, 공인회계사 김요한입니다. 미국 회계법인 세무팀에서 경력을 쌓은 뒤 2010년 LA 윌셔에 사무실을 열었고, 그동안 한인 개인과 사업자 여러분의 세금과 장부를 함께 지켜 왔습니다.",
        "영어로 된 세법과 IRS 통지서 앞에서 막막해하시는 분들을 많이 만났습니다. 그래서 어려운 내용도 한국어로 쉽게 풀어 설명드리고, 첫 상담부터 신고 마무리까지 제가 직접 맡습니다. 신고 한 번으로 끝나는 관계가 아니라, 해마다 믿고 맡기실 수 있는 회계사가 되겠습니다.",
      ],
      credTitle: "학력 · 자격 · 경력",
      officeTitle: "사무실",
      officeBody: "윌셔 블러바드 사무실에서 편안하게 상담받으실 수 있습니다. 건물 지하 주차장을 이용하실 수 있습니다.",
    },
    servicesPage: {
      title: "서비스",
      lead: "서비스별로 누구를 위한 것인지, 무엇을 해 드리는지, 무엇을 준비하시면 되는지 정리했습니다.",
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
      lead: "개인 · 사업자 · 한국 관련 세무 자료와 2027년 마감일, 자주 묻는 질문입니다.",
      note: "일반적인 연방 마감일 기준입니다. 개인 상황에 따라 달라질 수 있으니 상담으로 확인하세요.",
      checklistTitle: "개인 세금 보고 준비 서류",
      checklist: ["신분증과 SSN / ITIN", "W-2, 1099 소득 자료", "전년도 세금 신고서", "모기지 이자(1098)·재산세 자료", "학자금·의료비·기부금 영수증", "해외 계좌가 있으면 연중 최고 잔액"],
      resEyebrow: "TAX RESOURCES",
      resTitle: "주제별 세무 자료",
      checklistLabel: "준비 서류",
      guideLabel: "꼭 알아 둘 내용",
      cats: [
        {
          k: "개인 세금",
          intro: "직장인 · 프리랜서 · 은퇴자의 연방 · 캘리포니아 소득세",
          checklist: ["신분증과 SSN / ITIN", "W-2, 1099 소득 자료", "전년도 세금 신고서", "모기지 이자(1098) · 재산세 자료", "학자금 · 의료비 · 기부금 영수증", "자녀 · 부양가족 정보"],
          guides: [
            { t: "환급을 늘리는 공제 항목 정리", d: "표준공제와 항목별 공제, 자녀 세액공제, 은퇴 계좌 납입 공제를 비교합니다." },
            { t: "1099 프리랜서의 예정세금", d: "분기마다 내야 하는 예정세금과 가산세를 피하는 방법입니다." },
            { t: "캘리포니아 주 세금에서 놓치기 쉬운 것", d: "임차인 공제, 주 정부 자녀 공제 등 연방과 다른 항목들입니다." },
          ],
        },
        {
          k: "사업자 세금",
          intro: "개인사업자 · LLC · S-Corp · 법인의 세금과 장부",
          checklist: ["연간 손익 자료 또는 장부", "사업용 은행 · 카드 명세서", "급여 기록과 940 · 941 신고서", "1099 지급 내역", "차량 · 장비 구입 자료", "판매세 신고 내역"],
          guides: [
            { t: "LLC와 S-Corp, 무엇이 유리할까", d: "순이익 규모에 따라 달라지는 자영업세 절감 효과를 계산해 봅니다." },
            { t: "S-Corp 대표 급여는 얼마가 적정한가", d: "IRS가 보는 '적정 급여' 기준과 실무에서 정하는 방법입니다." },
            { t: "1월 말까지 끝내야 할 1099 발급", d: "외주 · 임대료 지급분 1099-NEC · MISC 발급 대상과 마감입니다." },
          ],
        },
        {
          k: "한국 관련 세무",
          intro: "한국에 계좌 · 소득 · 재산이 있는 분을 위한 미국 세무",
          checklist: ["한국 계좌별 연중 최고 잔액", "한국 소득 (근로 · 임대 · 이자) 자료", "한국 부동산 보유 · 매각 자료", "한국에서 낸 세금 납부 증명", "한국 보험 · 연금 상품 자료", "증여 · 상속 관련 서류"],
          guides: [
            { t: "FBAR 신고, 누가 해야 하나", d: "해외 계좌 잔액 합계가 연중 한 번이라도 $10,000을 넘으면 신고 대상입니다." },
            { t: "FATCA (Form 8938)와 FBAR의 차이", d: "기준 금액과 신고 방법이 달라 두 가지를 모두 해야 할 수 있습니다." },
            { t: "한국 부동산을 팔거나 물려받을 때", d: "미국 양도소득세, 외국납부세액공제, Form 3520 신고를 확인합니다." },
          ],
        },
      ],
      faqTitle: "자주 묻는 질문",
      faq: [
        { q: "상담 비용이 있나요?", a: "첫 상담(30분)은 무료입니다. 상황을 듣고 필요한 업무와 예상 비용을 먼저 안내해 드립니다." },
        { q: "방문하지 않고도 진행할 수 있나요?", a: "네. 서류는 방문 없이 보내 주시면 되고, 상담은 전화·화상으로 진행합니다. 타주에 계신 고객도 많습니다." },
        { q: "마감일을 넘기면 어떻게 되나요?", a: "가산세와 이자가 붙을 수 있어, 늦었더라도 빨리 상담하시는 것이 좋습니다." },
        { q: "한국에 있는 계좌도 신고해야 하나요?", a: "해외 계좌 잔액 합계가 일정 금액을 넘으면 FBAR 신고 대상이 될 수 있습니다. 상담으로 확인하세요." },
      ],
    },
    upload: {
      title: "고객 자료 업로드",
      lead: "세금 서류는 이메일 대신 암호화된 보안 링크로 보내 주세요.",
      stepsTitle: "자료 보내는 방법",
      steps: [
        { t: "보안 링크 받기", d: "상담 후 고객님 전용 업로드 링크를 문자나 이메일로 보내 드립니다." },
        { t: "서류 올리기", d: "휴대폰으로 찍은 사진이나 PDF를 연도와 종류를 골라 올리시면 됩니다." },
        { t: "접수 확인", d: "회계사가 직접 확인하고, 빠진 서류가 있으면 1영업일 안에 연락드립니다." },
      ],
      boxTitle: "서류 올리기",
      name: "성함",
      year: "세금 연도",
      years: ["2026년 (2027년 신고)", "2025년", "2024년 이전"],
      kind: "서류 종류",
      kinds: ["W-2 · 1099 소득 자료", "공제 영수증", "사업 장부 · 은행 명세서", "IRS · FTB 통지서", "한국 계좌 · 소득 자료", "기타"],
      drop: "여기에 파일을 끌어다 놓거나 눌러서 선택하세요",
      dropSub: "PDF · JPG · PNG · 엑셀, 파일당 최대 50MB",
      submit: "업로드",
      sent: "시안이라 실제로 올라가지는 않습니다. 실제 홈페이지에서는 암호화된 보안 파일 공유 서비스로 연결됩니다.",
      securityTitle: "고객 정보 보호",
      security: ["전송과 보관 모두 암호화됩니다", "SSN이 적힌 서류는 일반 이메일로 보내지 마세요", "신고가 끝난 서류는 보관 기간 후 안전하게 폐기합니다"],
      checklistTitle: "올해 준비하실 서류",
      checklistMore: "주제별 준비 서류 보기",
    },
    admin: {
      link: "관리자",
      title: "후기 관리",
      badge: "관리자 화면 · 시안",
      demoNote: "시안용 관리자 화면입니다. 입력한 후기는 저장되지 않고, 새로고침하면 처음 상태로 돌아갑니다. 실제 사이트에서는 회계사님만 로그인해서 쓰실 수 있습니다.",
      formTitle: "새 후기 추가",
      quote: "후기 내용",
      quotePh: "고객이 남긴 후기를 그대로 붙여 넣으세요.",
      name: "고객 이름",
      namePh: "예: 김민○",
      kind: "고객 구분",
      kindPh: "예: 개인 고객, 식당 운영",
      date: "후기 날짜",
      stars: "별점",
      add: "후기 추가",
      added: "추가했습니다. 홈과 회계사 소개 페이지의 후기 구역에 바로 보입니다.",
      listTitle: "등록된 후기",
      shown: "표시 중",
      hiddenL: "숨김",
      hide: "숨기기",
      show: "보이기",
      remove: "삭제",
      view: "홈에서 확인하기",
      empty: "등록된 후기가 없습니다.",
      month: (y: string, m: string) => `${y}년 ${Number(m)}월`,
    },
    contact: {
      title: "상담 신청",
      lead: "신청서를 남겨 주시면 회계사가 직접 연락드립니다. 첫 상담은 무료입니다.",
      bookTitle: "온라인 상담 예약",
      bookNote: "실제 홈페이지에서는 회계사님 구글·아웃룩 캘린더와 연결되어 예약이 바로 잡힙니다.",
      calendlyNote: "시안 안내: 베이직 플랜의 예약 화면(Calendly 무료)을 재현한 모습입니다. 오른쪽 위에 Calendly 표시가 붙고, 색은 Calendly 기본 파란색, 버튼과 안내 문구는 영어로 나옵니다. 상담 이름과 설명은 한국어로 적을 수 있습니다.",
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
      cards: { visit: "사무실 방문", call: "전화 상담", mail: "이메일" },
      hours: "월–금 9:00–18:00 · 2–4월 토요일 예약 상담 · 건물 지하 주차",
    },
  },
  en: {
    brand: "Yohan Kim, CPA",
    brandSub: "CERTIFIED PUBLIC ACCOUNTANT",
    util: { hours: "Mon–Fri 9:00–6:00 · Saturdays in tax season", portal: "Upload Documents" },
    nav: { home: "Home", about: "About", services: "Services", tax: "Tax Resources", contact: "Request a Consultation" },
    callCta: "Call Us",
    bookCta: "Request a Consultation",
    seeServices: "See Services",
    more: "Learn more",
    hero: {
      title: ["Yohan Kim CPA Tax & Accounting", "Los Angeles Koreatown"],
      sub: "For Individuals, Small Businesses & Korean-American Owners",
      promise: ["No hand-offs.", "A CPA with 16+ years of experience handles your case, start to finish."],
      body: "From our Wilshire office, we help Los Angeles individuals and businesses lower their taxes, keep clean books and resolve IRS issues.",
    },
    intro: {
      eyebrow: "YOHAN KIM CPA · TAX · ACCOUNTING",
      title: "Not just a tax preparer — a year-round tax and accounting partner.",
      points: [
        "We start with a tax and accounting review",
        "We build a year-round tax reduction plan",
        "We clean up and keep up your books, payroll and sales tax",
        "We manage S-Corp and LLC salary decisions and estimated taxes",
        "We handle IRS and FTB notices directly",
        "We cover Korea-related filings such as FBAR",
        "We explain everything clearly, in English or Korean",
      ],
    },
    band: {
      title: ["A Los Angeles CPA Firm", "for Individuals & Small Business"],
      sub: "Based on Wilshire Blvd in Koreatown",
      body: "Visit our Koreatown office or work with us by phone and email. In your first consultation we listen to your situation and tell you what matters most.",
    },
    callback: {
      eyebrow: "Schedule a Call",
      title: ["Books You Can Rely On,", "Proactive Advice."],
      name: "Your name",
      phone: "Phone",
      email: "Email",
      submit: "Request Callback",
      note: "We don't share your data.",
      sent: "This mockup doesn't send messages. On the live site, requests go straight to your inbox.",
    },
    breakdownTitle: "Services Breakdown",
    homeHero: {
      eyebrow: "INTEGRITY · TRUST · PROFESSIONALISM",
      aboutEyebrow: "ABOUT US · SINCE 2010",
      aboutTitle: "Your Koreatown CPA, Yohan Kim",
      aboutBody: "Since 2010, from our office on Wilshire Blvd, we have helped individuals and businesses with tax filing, accounting and IRS matters. Your CPA handles your case personally, start to finish, and explains everything clearly in English or Korean.",
      aboutBodyShort: "Since 2010 on Wilshire Blvd, helping individuals and businesses with tax and accounting, handled personally by your CPA.",
      aboutMore: "About Yohan Kim",
      areasEyebrow: "PRACTICE AREAS",
      areasTitle: "Practice areas",
    },
    services: [
      { t: "Individual Tax", h: "W-2, 1099 & retirement income", d: "Federal and California returns and refunds for employees, contractors and retirees." },
      { t: "Business Tax", h: "LLC, S-Corp & corporate returns", d: "From Schedule C to 1120-S, with a year-round tax plan for your business." },
      { t: "Bookkeeping & Payroll", h: "Books you can rely on", d: "Monthly bookkeeping, payroll with 940/941 filings, and sales tax returns." },
      { t: "Business Formation", h: "Start on the right foot", d: "LLC and corporation setup, entity comparison, annual state filings." },
      { t: "IRS & FTB Representation", h: "Notices and audits", d: "We review notices, represent you in audits and negotiate payment plans." },
      { t: "Korea-Related Tax", h: "FBAR & FATCA", d: "Foreign account reporting and U.S. tax for income or property in Korea." },
    ],
    values: {
      eyebrow: "INTEGRITY · TRUST · PROFESSIONALISM",
      title: ["We help you lower taxes,", "stay compliant and save time"],
      items: [
        { t: "About Us", d: "Yohan Kim handles your case personally, from the first call to the final filing. No hand-offs.", go: "about" as Page },
        { t: "Your Accounting Partner", d: "We keep your books and payroll and advise you year-round on taxes and business decisions.", go: "services" as Page },
        { t: "Free Consultation", d: "Tell us about your situation and we'll review where you could save taxes and time — at no cost.", go: "contact" as Page },
      ],
    },
    industries: {
      eyebrow: "INDUSTRIES",
      title: "Industries we serve",
      items: ["Restaurants & Food", "Retail & Wholesale", "Construction", "Real Estate & Rentals", "Medical & Dental", "Beauty & Services", "Professionals & Freelancers", "Non-profits & Churches"],
    },
    process: {
      eyebrow: "HOW IT WORKS",
      title: "Four steps, start to finish",
      steps: [
        { t: "Free consultation", d: "Tell us your situation by phone or online, and we'll recommend next steps." },
        { t: "Gather documents", d: "We send a checklist and collect documents by email or in person." },
        { t: "Review & planning", d: "Your CPA reviews everything and walks you through deductions and savings." },
        { t: "File & follow up", d: "We e-file, confirm the result and plan ahead for next year." },
      ],
    },
    profile: {
      eyebrow: "MEET YOUR CPA",
      name: "Yohan Kim, CPA",
      role: "Certified Public Accountant",
      quote: "Good tax work starts with understanding a client's situation, not just the numbers. I take care of every client personally.",
      creds: [
        { k: "License", v: "California CPA (2009) · IRS representation rights" },
        { k: "Education", v: "B.S. in Accounting · M.S. in Taxation" },
        { k: "Experience", v: "16+ years · U.S. CPA firm tax practice, own practice since 2010" },
        { k: "Languages", v: "English · Korean" },
      ],
      more: "Full bio",
    },
    reviews: {
      eyebrow: "CLIENT REVIEWS",
      title: "What clients say",
      items: [
        { q: "He explained my taxes patiently and clearly. For the first time, I actually understood my own return.", a: "J. Park", r: "Individual client · April 2025" },
        { q: "Handing over our books and payroll took a monthly headache off my plate. He reminds us before every deadline.", a: "S. Lee", r: "Restaurant owner · September 2025" },
        { q: "I panicked when an IRS letter arrived. He pinpointed the issue and resolved it quickly.", a: "D. Choi", r: "Self-employed · February 2026" },
      ],
    },
    trust: {
      stats: [
        { n: "16+", l: "Years in practice" },
        { n: "1,200+", l: "Individual & business returns" },
        { n: "300+", l: "Long-term clients each year" },
        { n: "150+", l: "IRS & FTB notices and audits resolved" },
      ],
      badgesTitle: "Licenses & memberships",
      badges: ["AICPA Member", "CalCPA Member", "KASCPA Member", "IRS Authorized e-file Provider", "IRS Representation (Circular 230)"],
      timelineEyebrow: "CAREER",
      timelineTitle: "Career highlights",
      timeline: [
        { y: "2006", t: "Joined the tax team of a mid-size U.S. CPA firm" },
        { y: "2009", t: "Licensed as a California CPA" },
        { y: "2010", t: "Opened Yohan Kim, CPA on Wilshire Blvd, Los Angeles" },
        { y: "2015", t: "Expanded monthly bookkeeping and payroll for small businesses" },
        { y: "2020", t: "Grew IRS and FTB notice and audit representation" },
        { y: "2024", t: "Expanded Korea-related tax services (FBAR, FATCA, property in Korea)" },
      ],
      activitiesEyebrow: "IN THE COMMUNITY",
      activitiesTitle: "Serving the Korean-American community",
      activities: [
        { t: "Tax column", d: "A seasonal tax column for Korean-language newspaper readers." },
        { t: "Tax seminars", d: "Seminars for chambers of commerce, churches and community groups." },
        { t: "Free tax clinic", d: "Volunteering at a free community tax clinic before every April deadline." },
      ],
      reviewsNote: "Reviews and names in this mockup are samples, to be replaced with real client reviews.",
    },
    blog: {
      eyebrow: "Our Latest Tax & Accounting Articles",
      title: "Blog",
      body: "Learn about lowering your taxes, growing a business and keeping clean books.",
      items: [
        { t: "Six documents to gather for the 2027 filing season", img: P.taxDesk },
        { t: "LLC or S-Corp: which is right for your business?", img: P.savings },
        { t: "Have a bank account in Korea? What to know about FBAR", img: P.news },
      ],
      read: "Read blog",
    },
    deadlines: { eyebrow: "TAX CALENDAR", title: "Upcoming tax deadlines", more: "See the full tax calendar" },
    cta: { eyebrow: "LET'S START TOGETHER", title: "Let's start together", body: "No hand-offs — Yohan Kim handles your case personally, from the first call to the final filing. Your first consultation is free." },
    office: { title: "Our Office", hours: "Office hours", hoursV: "Mon–Fri 9:00–6:00 · Saturdays Feb–Apr by appointment" },
    footer: {
      about: "A CPA office on Wilshire Blvd in Koreatown, helping individuals and businesses with tax, accounting and IRS matters in English and Korean.",
      cols: { services: "Services", info: "Resources", contact: "Contact" },
      disclaimer: "Information on this website is general in nature and is not tax advice. Please consult us about your specific situation.",
      copy: "© 2027 Yohan Kim, CPA. All rights reserved. · This page is a mockup.",
    },
    about: {
      title: "About",
      lead: "Your CPA handles your case personally, start to finish.",
      bioTitle: "A note from Yohan Kim",
      bio: [
        "Hello, I'm Yohan Kim, CPA. After building my career on the tax team of a U.S. CPA firm, I opened my own office on Wilshire Blvd in 2010, and I have been looking after the taxes and books of individuals and businesses in Los Angeles ever since.",
        "Many clients come to me overwhelmed by tax rules and IRS letters. I explain things plainly, in English or Korean, and I handle every case personally from the first call to the final filing. My goal is to be the CPA you trust year after year, not just at tax time.",
      ],
      credTitle: "Education, license & experience",
      officeTitle: "Our office",
      officeBody: "Meet us at our office on Wilshire Blvd. Parking is available in the building garage.",
    },
    servicesPage: {
      title: "Services",
      lead: "Who each service is for, what we do, and what to bring.",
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
      title: "Tax Resources",
      lead: "Individual, business and Korea-related tax resources, 2027 deadlines and common questions.",
      note: "General federal deadlines. Your situation may differ — please confirm with us.",
      checklistTitle: "Individual return checklist",
      checklist: ["Photo ID and SSN / ITIN", "W-2 and 1099 forms", "Last year's tax return", "Mortgage interest (1098) and property tax", "Tuition, medical and donation receipts", "Highest yearly balance of any foreign accounts"],
      resEyebrow: "TAX RESOURCES",
      resTitle: "Resources by topic",
      checklistLabel: "What to bring",
      guideLabel: "Good to know",
      cats: [
        {
          k: "Individual",
          intro: "Federal and California income tax for employees, contractors and retirees",
          checklist: ["Photo ID and SSN / ITIN", "W-2 and 1099 forms", "Last year's tax return", "Mortgage interest (1098) and property tax", "Tuition, medical and donation receipts", "Children and dependents' details"],
          guides: [
            { t: "Deductions that increase your refund", d: "Standard vs. itemized, child tax credit and retirement contributions compared." },
            { t: "Estimated taxes for 1099 earners", d: "Quarterly payments and how to avoid underpayment penalties." },
            { t: "California items people often miss", d: "Renter's credit, state child credits and other differences from federal." },
          ],
        },
        {
          k: "Business",
          intro: "Tax and books for sole proprietors, LLCs, S-Corps and corporations",
          checklist: ["Annual P&L or books", "Business bank and card statements", "Payroll records and 940/941 filings", "1099 payments made", "Vehicle and equipment purchases", "Sales tax filings"],
          guides: [
            { t: "LLC or S-Corp: which saves more?", d: "How self-employment tax savings change with your net profit." },
            { t: "What's a reasonable S-Corp salary?", d: "How the IRS looks at owner pay, and how to set it in practice." },
            { t: "1099s due by January 31", d: "Who needs a 1099-NEC or MISC for contractor and rent payments." },
          ],
        },
        {
          k: "Korea-Related",
          intro: "U.S. tax for accounts, income or property in Korea",
          checklist: ["Highest yearly balance of each Korean account", "Korean income (wages, rent, interest)", "Korean property ownership or sale records", "Proof of taxes paid in Korea", "Korean insurance and pension products", "Gift or inheritance documents"],
          guides: [
            { t: "Who has to file an FBAR?", d: "Anyone whose foreign accounts total more than $10,000 at any point in the year." },
            { t: "FATCA (Form 8938) vs. FBAR", d: "Different thresholds and filing methods; you may need both." },
            { t: "Selling or inheriting property in Korea", d: "U.S. capital gains, foreign tax credit and Form 3520 reporting." },
          ],
        },
      ],
      faqTitle: "Frequently asked questions",
      faq: [
        { q: "Is there a consultation fee?", a: "Your first 30-minute consultation is free. We listen first, then explain the work needed and the expected fee." },
        { q: "Can I do this without visiting?", a: "Yes. You can send documents without coming in, and we meet by phone or video. Many clients live out of state." },
        { q: "What if I miss a deadline?", a: "Penalties and interest can apply, so reach out as soon as possible." },
        { q: "Do I need to report accounts in Korea?", a: "If your foreign account balances exceed a threshold, you may need to file an FBAR. Ask us." },
      ],
    },
    upload: {
      title: "Upload Documents",
      lead: "Please send tax documents through an encrypted, secure link, not regular email.",
      stepsTitle: "How to send your documents",
      steps: [
        { t: "Get your secure link", d: "After your consultation, we text or email you a private upload link." },
        { t: "Upload", d: "Upload phone photos or PDFs and tag them by tax year and type." },
        { t: "We confirm", d: "Your CPA reviews them and contacts you within one business day if anything is missing." },
      ],
      boxTitle: "Upload files",
      name: "Your name",
      year: "Tax year",
      years: ["2026 (filed in 2027)", "2025", "2024 or earlier"],
      kind: "Document type",
      kinds: ["W-2 / 1099 income", "Deduction receipts", "Business books / bank statements", "IRS / FTB notice", "Korean accounts / income", "Other"],
      drop: "Drag files here or click to choose",
      dropSub: "PDF, JPG, PNG, Excel · up to 50MB each",
      submit: "Upload",
      sent: "This mockup doesn't upload files. The live site connects to an encrypted file-sharing service.",
      securityTitle: "How we protect your data",
      security: ["Encrypted in transit and at rest", "Please don't email documents showing your SSN", "Documents are securely destroyed after the retention period"],
      checklistTitle: "Documents to gather this year",
      checklistMore: "See checklists by topic",
    },
    admin: {
      link: "Admin",
      title: "Manage Reviews",
      badge: "Admin · Mockup",
      demoNote: "This is a mockup of the admin screen. Reviews you add are not saved and disappear when you refresh. On the live site, only you can sign in here.",
      formTitle: "Add a review",
      quote: "Review",
      quotePh: "Paste the client's review here.",
      name: "Client name",
      namePh: "e.g. M. Kim",
      kind: "Client type",
      kindPh: "e.g. Individual client, Restaurant owner",
      date: "Review date",
      stars: "Rating",
      add: "Add review",
      added: "Added. It now shows in the reviews section on Home and About.",
      listTitle: "Reviews",
      shown: "Shown",
      hiddenL: "Hidden",
      hide: "Hide",
      show: "Show",
      remove: "Delete",
      view: "See it on Home",
      empty: "No reviews yet.",
      month: (y: string, m: string) => `${["January","February","March","April","May","June","July","August","September","October","November","December"][Number(m) - 1]} ${y}`,
    },
    contact: {
      title: "Request a Consultation",
      lead: "Send us a message and Yohan will get back to you personally. Your first consultation is free.",
      bookTitle: "Book online",
      bookNote: "On the live site, bookings go straight into your Google or Outlook calendar.",
      calendlyNote: "Mockup note: this recreates the basic plan's booking screen (Calendly free plan) — Calendly branding in the corner and Calendly's default blue.",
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
      cards: { visit: "Visit", call: "Call", mail: "Email" },
      hours: "Mon–Fri 9:00–6:00 · Saturdays Feb–Apr by appointment · Building garage parking",
    },
  },
} as const;

// 2027 filing season, general federal dates (weekend dates already rolled forward).
const deadlines = {
  ko: [
    { m: "JAN", d: "15", t: "2026년 4분기 예정세금 납부" },
    { m: "FEB", d: "1", t: "W-2 · 1099-NEC 발급·제출" },
    { m: "MAR", d: "15", t: "S-Corp · 파트너십 신고 (1120-S, 1065)" },
    { m: "APR", d: "15", t: "개인 소득세 신고 (1040) · FBAR · 1분기 예정세금" },
    { m: "OCT", d: "15", t: "연장한 개인 소득세 신고 마감" },
  ],
  en: [
    { m: "JAN", d: "15", t: "Q4 2026 estimated tax payment" },
    { m: "FEB", d: "1", t: "W-2 and 1099-NEC filing" },
    { m: "MAR", d: "15", t: "S-Corp and partnership returns (1120-S, 1065)" },
    { m: "APR", d: "15", t: "Individual returns (1040), FBAR, Q1 estimated tax" },
    { m: "OCT", d: "15", t: "Extended individual returns due" },
  ],
};

const valueIcons = [
  "M4 16l4-5 3 3 5-7M14 7h2v2", // trend
  "M3 4h14v10H3zM7 18h6M10 14v4M6 8l2 2 4-4", // monitor check
  "M3 8l7-5 7 5M5 8v7M9 8v7M11 8v7M15 8v7M3 17h14", // bank
];

export default function YohanKimCpa() {
  const [lang, setLang] = useState<Lang>("ko");
  const [page, setPage] = useState<Page>("home");
  // Reviews live only in memory: the admin mockup edits them, nothing is saved.
  const [reviews, setReviews] = useState<Record<Lang, ReviewItem[]>>(() => ({
    ko: [...copy.ko.reviews.items],
    en: [...copy.en.reviews.items],
  }));
  const langReviews = reviews[lang];
  const setLangReviews = (next: ReviewItem[]) => setReviews((prev) => ({ ...prev, [lang]: next }));
  const nav = useMobileNav<HTMLDivElement>();
  const c = copy[lang];

  const go = (p: Page) => {
    setPage(p);
    nav.setOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const pages = ["home", "about", "services", "tax", "contact"] as const;

  return (
    <div className="min-h-screen break-keep bg-white font-sans" style={{ color: INK }}>
      {/* Utility bar */}
      <div className="hidden text-[13px] text-slate-300 md:block" style={{ background: INK }}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-2">
          <div className="flex items-center gap-6">
            <a href={PHONE_HREF} className="hover:text-white">
              <Icon d="M3 5a2 2 0 012-2h2l2 5-2.5 1.5a11 11 0 005 5L13 12l5 2v2a2 2 0 01-2 2A15 15 0 013 5z" /> {PHONE}
            </a>
            <a href={`mailto:${EMAIL}`} className="hover:text-white">
              <Icon d="M3 6h14v9H3zM3 6l7 5 7-5" /> {EMAIL}
            </a>
            <span>
              <Icon d="M10 18s6-5.5 6-10a6 6 0 10-12 0c0 4.5 6 10 6 10zM10 10a2 2 0 100-4 2 2 0 000 4z" /> 4221 Wilshire Blvd, Los Angeles
            </span>
          </div>
          <div className="flex items-center gap-5">
            <span>{c.util.hours}</span>
            {SHOW_UPLOAD && (
              <button onClick={() => go("upload")} className="font-semibold text-white hover:underline">
                {c.util.portal} →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="sticky top-[44px] z-40 border-b border-slate-200 bg-white/95 backdrop-blur" ref={nav.ref}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
          <button onClick={() => go("home")} className="flex items-center gap-3 text-left">
            <span className="shrink-0"><Logo /></span>
            <span>
              <span className={`${serif} block whitespace-nowrap text-[16px] font-semibold tracking-tight sm:text-[18px]`}>{c.brand}</span>
              <span className="hidden whitespace-nowrap text-[10px] font-semibold tracking-[0.24em] text-slate-500 sm:block">{c.brandSub}</span>
            </span>
          </button>
          <nav className="hidden items-center gap-7 lg:flex">
            {pages.map((p) => (
              <button
                key={p}
                onClick={() => go(p)}
                className={`${serif} text-[15px] transition ${page === p ? "font-semibold" : "text-slate-600 hover:text-[#1c2a3a]"}`}
                style={page === p ? { color: TAN } : undefined}
              >
                {c.nav[p]}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <LangToggle lang={lang} setLang={setLang} />
            <span className="hidden sm:inline-block">
              <Pill onClick={() => go("contact")}>{c.bookCta}</Pill>
            </span>
            <button className="p-2 lg:hidden" aria-label="menu" onClick={() => nav.setOpen(!nav.open)}>
              <MenuIcon open={nav.open} size={22} />
            </button>
          </div>
        </div>
        {nav.open && (
          <div className="border-t border-slate-200 bg-white px-6 py-3 lg:hidden">
            {pages.map((p) => (
              <button key={p} onClick={() => go(p)} className={`${serif} block w-full border-b border-slate-100 py-3 text-left text-base`}>
                {c.nav[p]}
              </button>
            ))}
            {SHOW_UPLOAD && (
              <button onClick={() => go("upload")} className={`${serif} block w-full py-3 text-left text-base`} style={{ color: TAN }}>
                {c.util.portal} →
              </button>
            )}
          </div>
        )}
      </header>

      {/* Mobile menu backdrop: tapping anywhere outside the open menu closes it.
          It also swallows that tap, so nothing underneath is triggered by accident. */}
      {nav.open && (
        <div
          aria-hidden
          className="fixed inset-0 z-30 bg-black/20 lg:hidden"
          onTouchStart={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => nav.setOpen(false)}
        />
      )}

      {page === "home" && <Home lang={lang} go={go} reviews={langReviews} />}
      {page === "about" && <About lang={lang} go={go} reviews={langReviews} />}
      {page === "services" && <Services lang={lang} go={go} />}
      {page === "tax" && <Tax lang={lang} go={go} />}
      {page === "contact" && <Contact lang={lang} />}
      {SHOW_UPLOAD && page === "upload" && <Upload lang={lang} go={go} />}
      {page === "admin" && <Admin lang={lang} go={go} reviews={langReviews} setReviews={setLangReviews} />}

      <Footer lang={lang} go={go} />

      {/* Mobile sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden">
        <a href={PHONE_HREF} className="py-3.5 text-center text-[15px] font-semibold">
          {c.callCta}
        </a>
        <button onClick={() => go("contact")} className="py-3.5 text-center text-[15px] font-semibold text-white" style={{ background: TAN }}>
          {c.bookCta}
        </button>
      </div>
    </div>
  );
}

/* ---------- building blocks ---------- */

function Logo({ light }: { light?: boolean }) {
  const col = light ? "#fff" : INK;
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden>
      <path d="M22 2l18 10v20L22 42 4 32V12z" stroke={col} strokeWidth="1.6" />
      <path d="M22 9l12 7v12l-12 7-12-7V16z" stroke={TAN} strokeWidth="1.2" />
      <text x="22" y="26.5" textAnchor="middle" fontSize="11" fontWeight="700" fill={col} fontFamily="Georgia, serif">
        YK
      </text>
    </svg>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="mr-1.5 inline -translate-y-px" aria-hidden>
      <path d={d} strokeLinecap="round" strokeLinejoin="round" />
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
          className={`rounded-full px-2.5 py-1 ${lang === l ? "text-white" : "text-slate-500"}`}
          style={lang === l ? { background: INK } : undefined}
        >
          {l === "ko" ? "한국어" : "EN"}
        </button>
      ))}
    </div>
  );
}

function Pill({ onClick, children, outline, large }: { onClick?: () => void; children: ReactNode; outline?: boolean; large?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`${serif} rounded-full font-semibold italic transition hover:opacity-90 ${large ? "px-8 py-3.5 text-[16px]" : "px-5 py-2.5 text-[14px]"} ${
        outline ? "bg-white" : "text-white"
      }`}
      style={outline ? { color: INK } : { background: TAN }}
    >
      {children}
    </button>
  );
}

function Eyebrow({ children, center }: { children: ReactNode; center?: boolean }) {
  return (
    <div className={`text-[11px] font-bold tracking-[0.28em] ${center ? "text-center" : ""}`} style={{ color: TAN }}>
      {children}
    </div>
  );
}

function Title({ children, center, light, size = "md" }: { children: ReactNode; center?: boolean; light?: boolean; size?: "md" | "lg" }) {
  return (
    <h2
      className={`${serif} mt-4 font-semibold leading-snug tracking-tight ${size === "lg" ? "text-[30px] sm:text-[40px]" : "text-[26px] sm:text-[32px]"} ${
        center ? "text-center" : ""
      } ${light ? "text-white" : ""}`}
    >
      {children}
    </h2>
  );
}

function Photo({ id, alt = "", className = "", sizes = "100vw", priority }: { id: string; alt?: string; className?: string; sizes?: string; priority?: boolean }) {
  return (
    <div className={`${className.includes("absolute") ? "" : "relative "}overflow-hidden ${className}`}>
      <Image src={img(id)} alt={alt} fill sizes={sizes} className="object-cover" priority={priority} />
    </div>
  );
}

function PageHero({ title, lead, photo }: { title: string; lead: string; photo: string }) {
  return (
    <section className="relative">
      <Photo id={photo} className="absolute inset-0" priority />
      <div className="absolute inset-0" style={{ background: "rgba(20,28,48,.68)" }} />
      <div className="relative mx-auto max-w-4xl px-6 py-24 text-center sm:py-28">
        <h1 className={`${serif} text-[34px] font-semibold tracking-tight text-white sm:text-[46px]`}>{title}</h1>
        <span className="mx-auto mt-5 block h-px w-48" style={{ background: TAN }} />
        <p className={`${serif} mt-5 text-lg text-slate-100`}>{lead}</p>
      </div>
    </section>
  );
}

function Deadlines({ lang }: { lang: Lang }) {
  return (
    <ul className="divide-y divide-slate-200 border-y border-slate-200">
      {deadlines[lang].map((x) => (
        <li key={x.m} className="flex items-center gap-5 py-4">
          <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-md text-white" style={{ background: INK }}>
            <span className="text-[10px] font-semibold tracking-widest" style={{ color: "#d9bd94" }}>
              {x.m}
            </span>
            <span className={`${serif} text-lg font-bold leading-none`}>{x.d}</span>
          </span>
          <span className="text-[15px] text-slate-700">{x.t}</span>
        </li>
      ))}
    </ul>
  );
}

function Stars({ n = 5 }: { n?: number }) {
  return (
    <span className="tracking-[0.15em]" style={{ color: TAN }} aria-label={`${n} stars`}>
      {"★".repeat(n)}
      <span className="text-slate-300">{"★".repeat(5 - n)}</span>
    </span>
  );
}

// Mobile: one horizontal, snap-scrolling row with dots. md and up: the grid given in `desk`.
function Swipe({ items, desk }: { items: ReactNode[]; desk: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const onScroll = () => {
    const el = ref.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setIdx(atEnd ? items.length - 1 : Math.round(el.scrollLeft / (first.offsetWidth + 16)));
  };
  return (
    <>
      <div
        ref={ref}
        onScroll={onScroll}
        className={`-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] md:mx-0 md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden ${desk}`}
      >
        {items.map((it, i) => (
          <div key={i} className="w-[84%] shrink-0 snap-start md:w-auto">
            {it}
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-center gap-1.5 md:hidden" aria-hidden>
        {items.map((_, i) => (
          <span key={i} className="h-1.5 rounded-full transition-all" style={{ width: i === idx ? 18 : 6, background: i === idx ? TAN : "#cbd5e1" }} />
        ))}
      </div>
    </>
  );
}

// ckpcpas.com-style closing call to action, plus a sejongllp.com-style office block.
function ClosingCta({ lang, go }: { lang: Lang; go: (p: Page) => void }) {
  const c = copy[lang];
  return (
    <section className="relative">
      <Photo id={P.hollywood} className="absolute inset-0" />
      <div className="absolute inset-0" style={{ background: "rgba(20,28,48,.78)" }} />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 sm:py-24 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <div className="text-[11px] font-bold tracking-[0.28em]" style={{ color: "#d9bd94" }}>
            {c.cta.eyebrow}
          </div>
          <h2 className={`${serif} mt-4 text-[34px] font-semibold text-white sm:text-[44px]`}>{c.cta.title}</h2>
          <p className="mt-4 hidden text-lg text-slate-200 sm:block">{c.cta.body}</p>
          <div className="mt-8 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
            <button
              onClick={() => go("contact")}
              className={`${serif} whitespace-nowrap rounded-full px-3 py-3.5 text-[15px] font-semibold italic text-white transition hover:opacity-90 sm:px-8 sm:text-[16px]`}
              style={{ background: TAN }}
            >
              {c.bookCta}
            </button>
            <a
              href={PHONE_HREF}
              className={`${serif} whitespace-nowrap rounded-full border border-white/60 px-3 py-3.5 text-center text-[15px] font-semibold italic text-white hover:bg-white/10 sm:px-8 sm:text-[16px]`}
            >
              {PHONE}
            </a>
          </div>
        </div>
        <div className="hidden rounded-lg bg-white/95 p-8 sm:block">
          <div className={`${serif} text-xl font-semibold`}>{c.office.title}</div>
          <dl className="mt-5 space-y-4 text-[15px]">
            <div>
              <dt className="text-xs font-bold tracking-widest" style={{ color: TAN }}>
                ADDRESS
              </dt>
              <dd className="mt-1 text-slate-700">{ADDRESS}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold tracking-widest" style={{ color: TAN }}>
                TEL · EMAIL
              </dt>
              <dd className="mt-1 text-slate-700">
                <a href={PHONE_HREF}>{PHONE}</a> · <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold tracking-widest" style={{ color: TAN }}>
                {c.office.hours.toUpperCase()}
              </dt>
              <dd className="mt-1 text-slate-700">{c.office.hoursV}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

/* ---------- sections (each page composes these) ---------- */

type SectionProps = { lang: Lang; go: (p: Page) => void };

// Full-screen hero with a looping background video (sejongllp.com-style first screen).
// Video: Mixkit #47416, accountant in a suit working with a calculator and financial charts (Mixkit License, free use).
const HERO_VIDEO = "https://assets.mixkit.co/videos/47416/47416-720.mp4";
const HERO_POSTER = "https://assets.mixkit.co/videos/47416/47416-thumb-720-0.jpg";

function VideoHero({ lang, go }: SectionProps) {
  const c = copy[lang];
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    // Respect reduced-motion: show the poster frame instead of playing.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) ref.current?.pause();
  }, []);

  return (
    <section className="relative flex h-[calc(100svh-110px)] min-h-[560px] items-center justify-center overflow-hidden md:h-[calc(100svh-150px)]">
      <video
        ref={ref}
        className="absolute inset-0 h-full w-full object-cover"
        src={HERO_VIDEO}
        poster={HERO_POSTER}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden
      />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(14,20,36,.55) 0%, rgba(14,20,36,.62) 60%, rgba(14,20,36,.85) 100%)" }} />
      <div className="relative mx-auto max-w-4xl px-6 text-center">
        <div className="text-[11px] font-bold tracking-[0.32em] text-[#d9bd94] sm:text-[12px]">{c.homeHero.eyebrow}</div>
        <h1 className={`${serif} mt-6 text-[30px] font-semibold leading-tight text-white sm:text-[56px]`}>
          {c.hero.title[0].replace(/ · /g, "\u00a0·\u00a0")}
          <br />
          <span className="font-normal">{c.hero.title[1]}</span>
        </h1>
        <span className="mx-auto mt-7 block h-px w-56" style={{ background: "#d9bd94" }} />
        <p className={`${serif} mt-7 text-lg font-semibold text-white sm:text-xl`}>
          {c.hero.promise[0]}
          <br className="sm:hidden" /> {c.hero.promise[1]}
        </p>
        <p className="mt-3 hidden text-sm tracking-wide text-white/70 sm:block">{c.hero.sub}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Pill large onClick={() => go("contact")}>
            {c.bookCta}
          </Pill>
          <Pill large outline onClick={() => go("services")}>
            {c.seeServices}
          </Pill>
        </div>
      </div>
      <div className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[11px] tracking-[0.3em] text-white/70 sm:flex">
        SCROLL
        <span className="h-10 w-px animate-pulse bg-white/60" />
      </div>
    </section>
  );
}

// sejongllp.com: "Since … We are …" intro next to a photo.
function HomeIntro({ lang, go }: SectionProps) {
  const h = copy[lang].homeHero;
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 sm:py-24 md:grid-cols-2 md:gap-12">
      <div>
        <Eyebrow>{h.aboutEyebrow}</Eyebrow>
        <Title size="lg">{h.aboutTitle}</Title>
        <p className="mt-5 text-[15px] leading-relaxed text-slate-600 sm:hidden">{h.aboutBodyShort}</p>
        <p className="mt-6 hidden text-[16px] leading-relaxed text-slate-600 sm:block">{h.aboutBody}</p>
        <div className="mt-8">
          <Pill onClick={() => go("about")}>{h.aboutMore} →</Pill>
        </div>
      </div>
      <Photo id={P.consult} className="aspect-[4/3] w-full rounded-xl" sizes="(min-width:768px) 50vw, 100vw" />
    </section>
  );
}

// sejongllp.com: four "Practice Areas" cards.
function PracticeAreas({ lang, go }: SectionProps) {
  const c = copy[lang];
  const picks = [0, 1, 4, 5];
  return (
    <section style={{ background: SKY }}>
      <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
        <Eyebrow center>{c.homeHero.areasEyebrow}</Eyebrow>
        <Title center>{c.homeHero.areasTitle}</Title>
        <div className="mt-10 sm:mt-14">
          <Swipe
            desk="md:grid md:grid-cols-2 md:gap-6 lg:grid-cols-4"
            items={picks.map((i) => (
            <button key={i} onClick={() => go("services")} className="group h-full w-full overflow-hidden rounded-lg bg-white text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <Photo id={serviceImgs[i]} className="aspect-[4/3] w-full" sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" />
              <div className="p-6">
                <div className={`${serif} text-xl font-semibold`}>{c.services[i].t}</div>
                <p className="mt-2 text-[14.5px] leading-relaxed text-slate-600">{c.services[i].h}</p>
                <div className={`${serif} mt-4 text-sm font-semibold italic transition group-hover:translate-x-1`} style={{ color: TAN }}>
                  {c.more} →
                </div>
              </div>
            </button>
            ))}
          />
        </div>
      </div>
    </section>
  );
}

function ValuesSection({ lang, go }: SectionProps) {
  const c = copy[lang];
  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <Eyebrow center>{c.values.eyebrow}</Eyebrow>
      <Title center>
        {c.values.title[0]}
        <br />
        {c.values.title[1]}
      </Title>
      <div className="mt-10 sm:mt-14">
        <Swipe
          desk="md:grid md:grid-cols-3 md:gap-0"
          items={c.values.items.map((v, i) => (
          <button key={v.t} onClick={() => go(v.go)} className={`group h-full w-full rounded-lg border border-slate-200 p-6 text-left md:rounded-none md:border-0 md:border-slate-200 md:p-0 md:px-8 ${i > 0 ? "md:border-l" : "md:pl-0"}`}>
            <span className="flex h-12 w-12 items-center justify-center rounded-full" style={{ background: "#f4ece2", color: TAN }}>
              <svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
                <path d={valueIcons[i]} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <div className={`${serif} mt-6 text-xl font-semibold`}>{v.t}</div>
            <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{v.d}</p>
          </button>
          ))}
        />
      </div>
    </section>
  );
}

function ProcessSection({ lang }: { lang: Lang }) {
  const c = copy[lang];
  return (
    <section style={{ background: SKY }}>
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Eyebrow center>{c.process.eyebrow}</Eyebrow>
        <Title center>{c.process.title}</Title>
        <div className="mt-10 sm:mt-14">
          <Swipe
            desk="md:grid md:grid-cols-4 md:gap-6"
            items={c.process.steps.map((s, i) => (
            <div key={s.t} className="relative h-full rounded-lg bg-white/70 p-6 text-center md:bg-transparent md:p-0">
              {i < 3 && <span className="absolute left-[calc(50%+40px)] top-8 hidden h-px w-[calc(100%-80px)] bg-slate-400/50 md:block" />}
              <span className={`${serif} mx-auto flex h-16 w-16 items-center justify-center rounded-full border bg-white text-2xl`} style={{ borderColor: TAN, color: TAN }}>
                {i + 1}
              </span>
              <div className={`${serif} mt-5 text-lg font-semibold`}>{s.t}</div>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{s.d}</p>
            </div>
            ))}
          />
        </div>
      </div>
    </section>
  );
}

function ReviewsSection({ lang, reviews }: { lang: Lang; reviews: ReviewItem[] }) {
  const c = copy[lang];
  const shown = reviews.filter((r) => !r.hidden);
  if (shown.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
      <Eyebrow center>{c.reviews.eyebrow}</Eyebrow>
      <Title center>{c.reviews.title}</Title>
      <div className="mt-10 sm:mt-12">
        <Swipe
          desk="md:grid md:grid-cols-3 md:gap-6"
          items={shown.map((r, i) => (
          <figure key={`${r.a}-${i}`} className="flex h-full flex-col rounded-lg border border-slate-200 p-6 sm:p-8">
            <Stars n={r.stars} />
            <blockquote className={`${serif} mt-4 flex-1 text-[16px] leading-relaxed text-slate-700`}>“{r.q}”</blockquote>
            <figcaption className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-5">
              <span className={`${serif} flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white`} style={{ background: INK }}>
                {r.a.replace(/[^A-Za-z가-힣]/g, "").slice(0, 1)}
              </span>
              <span>
                <span className={`${serif} block font-semibold`}>{r.a}</span>
                <span className="block text-xs text-slate-500">{r.r}</span>
              </span>
            </figcaption>
          </figure>
          ))}
        />
      </div>
      <p className="mt-6 text-center text-[11px] text-slate-400">{c.trust.reviewsNote}</p>
    </section>
  );
}

function CallbackSection({ lang }: { lang: Lang }) {
  const c = copy[lang];
  const [sent, setSent] = useState(false);
  const onCallback = (e: FormEvent) => {
    e.preventDefault();
    setSent(true);
  };
  const input = "w-full rounded border border-slate-300 px-4 py-3.5 text-[15px] outline-none focus:border-[#b08d62]";
  return (
    <section className="mx-auto max-w-5xl px-6 py-20">
      <div className="relative grid items-start md:grid-cols-[1fr_1.15fr]">
        <Photo id={P.meeting} className="aspect-[4/5] w-full rounded-xl md:mr-[-60px]" sizes="(min-width:768px) 45vw, 100vw" />
        <form onSubmit={onCallback} className="relative z-10 -mt-16 rounded-xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10 md:mt-16">
          <div className={`${serif} text-[15px] italic`} style={{ color: TAN }}>
            {c.callback.eyebrow}
          </div>
          <h2 className={`${serif} mt-3 text-[28px] font-semibold leading-snug`}>
            {c.callback.title[0]}
            <br />
            {c.callback.title[1]}
          </h2>
          <div className="mt-7 grid gap-3">
            <input className={input} placeholder={c.callback.name} />
            <input className={input} placeholder={c.callback.phone} type="tel" />
            <input className={input} placeholder={c.callback.email} type="email" />
            <button type="submit" className={`${serif} mt-3 rounded py-4 font-semibold text-white hover:opacity-90`} style={{ background: TAN }}>
              {c.callback.submit}
            </button>
            <p className="text-xs text-slate-500">{sent ? c.callback.sent : c.callback.note}</p>
          </div>
        </form>
      </div>
    </section>
  );
}

function IndustriesSection({ lang }: { lang: Lang }) {
  const c = copy[lang];
  return (
    <section style={{ background: SKY }}>
      <div className="mx-auto max-w-6xl px-6 py-20">
        <Eyebrow center>{c.industries.eyebrow}</Eyebrow>
        <Title center>{c.industries.title}</Title>
        <div className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-slate-300/60 md:grid-cols-4">
          {c.industries.items.map((x) => (
            <div key={x} className={`${serif} bg-white px-6 py-7 text-center text-[16px] font-semibold`}>
              {x}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function BlogSection({ lang }: { lang: Lang }) {
  const c = copy[lang];
  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <p className={`${serif} text-center text-[15px]`}>{c.blog.eyebrow}</p>
      <h2 className={`${serif} mt-3 text-center text-3xl font-semibold`}>{c.blog.title}</h2>
      <p className="mt-4 hidden text-center text-sm text-slate-600 sm:block">{c.blog.body}</p>
      <div className="mt-10 sm:mt-12">
        <Swipe
          desk="md:grid md:grid-cols-3 md:gap-6"
          items={c.blog.items.map((b) => (
          <article key={b.t} className="h-full p-4 text-white" style={{ background: TAN }}>
            <Photo id={b.img} className="aspect-[16/10] w-full" sizes="(min-width:768px) 30vw, 100vw" />
            <div className={`${serif} px-1 pt-5 text-[17px] font-semibold leading-snug`}>{b.t}</div>
            <div className={`${serif} px-1 pb-2 pt-4 text-sm italic`}>{c.blog.read}</div>
          </article>
          ))}
        />
      </div>
    </section>
  );
}

// Numbers + license/membership badges, right under the hero (abccpas.com-style credibility).
function TrustStrip({ lang }: { lang: Lang }) {
  const t = copy[lang].trust;
  return (
    <section style={{ background: INK }} className="text-white">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-y-8 px-6 py-12 sm:gap-y-10 sm:py-16 md:grid-cols-4">
        {t.stats.map((s, i) => (
          <div key={s.l} className={`px-4 text-center ${i > 0 ? "md:border-l md:border-white/15" : ""}`}>
            <div className={`${serif} text-[40px] font-semibold leading-none sm:text-5xl`} style={{ color: "#d9bd94" }}>
              {s.n}
            </div>
            <div className="mt-3 text-[13.5px] text-white/75">{s.l}</div>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl items-center gap-x-3 gap-y-3 overflow-x-auto px-6 py-5 [scrollbar-width:none] sm:flex-wrap sm:justify-center sm:py-6 [&::-webkit-scrollbar]:hidden">
          <span className="mr-2 hidden text-[11px] font-bold tracking-[0.25em] text-white/50 sm:inline">{t.badgesTitle}</span>
          {t.badges.map((b) => (
            <span key={b} className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/20 px-4 py-1.5 text-[13px] text-white/85">
              <svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="#d9bd94" strokeWidth="2.2" aria-hidden>
                <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {b}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function CareerTimeline({ lang }: { lang: Lang }) {
  const t = copy[lang].trust;
  return (
    <section className="mx-auto max-w-4xl px-6 py-24">
      <Eyebrow center>{t.timelineEyebrow}</Eyebrow>
      <Title center>{t.timelineTitle}</Title>
      <ol className="relative mt-14 border-l pl-8 sm:ml-24" style={{ borderColor: "#e3d5c2" }}>
        {t.timeline.map((x) => (
          <li key={x.y} className="relative pb-10 last:pb-0">
            <span className="absolute -left-[39px] top-1.5 h-3.5 w-3.5 rounded-full border-2 bg-white" style={{ borderColor: TAN }} />
            <span className={`${serif} text-lg font-semibold sm:absolute sm:-left-[132px] sm:top-0 sm:w-20 sm:text-right`} style={{ color: TAN }}>
              {x.y}
            </span>
            <p className="mt-1 text-[16px] leading-relaxed text-slate-700 sm:mt-0">{x.t}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function CommunitySection({ lang }: { lang: Lang }) {
  const t = copy[lang].trust;
  return (
    <section style={{ background: SKY }}>
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Eyebrow center>{t.activitiesEyebrow}</Eyebrow>
        <Title center>{t.activitiesTitle}</Title>
        <div className="mt-10 sm:mt-12">
          <Swipe
            desk="md:grid md:grid-cols-3 md:gap-6"
            items={t.activities.map((a, i) => (
            <div key={a.t} className="h-full rounded-lg bg-white p-6 shadow-sm sm:p-8">
              <div className={`${serif} text-sm font-semibold`} style={{ color: TAN }}>
                0{i + 1}
              </div>
              <div className={`${serif} mt-3 text-xl font-semibold`}>{a.t}</div>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{a.d}</p>
            </div>
            ))}
          />
        </div>
      </div>
    </section>
  );
}

/* ---------- pages ---------- */

// Home stays short: full-screen video, trust numbers, a short intro, four practice areas, reviews, closing CTA.
function Home({ lang, go, reviews }: SectionProps & { reviews: ReviewItem[] }) {
  return (
    <>
      <VideoHero lang={lang} go={go} />
      <TrustStrip lang={lang} />
      <HomeIntro lang={lang} go={go} />
      <PracticeAreas lang={lang} go={go} />
      <ReviewsSection lang={lang} reviews={reviews} />
      <ClosingCta lang={lang} go={go} />
    </>
  );
}

function About({ lang, go, reviews }: SectionProps & { reviews: ReviewItem[] }) {
  const c = copy[lang];
  const a = c.about;
  return (
    <>
      <PageHero title={a.title} lead={a.lead} photo={P.office} />
      <section className="mx-auto grid max-w-6xl gap-14 px-6 py-24 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="relative">
          <Photo id={P.profile} className="aspect-[4/5] w-full rounded-xl" sizes="(min-width:1024px) 40vw, 100vw" />
        </div>
        <div>
          <Eyebrow>{c.profile.eyebrow}</Eyebrow>
          <Title>{c.profile.name}</Title>
          <div className="mt-1 text-slate-500">{c.profile.role}</div>
          <blockquote className={`${serif} mt-8 border-l-2 pl-6 text-xl leading-relaxed`} style={{ borderColor: TAN }}>
            {c.profile.quote}
          </blockquote>
          <h3 className={`${serif} mt-10 text-lg font-semibold`}>{a.bioTitle}</h3>
          {a.bio.map((p) => (
            <p key={p} className="mt-4 text-[16px] leading-relaxed text-slate-600">
              {p}
            </p>
          ))}
          <h3 className={`${serif} mt-10 text-lg font-semibold`}>{a.credTitle}</h3>
          <dl className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
            {c.profile.creds.map((x) => (
              <div key={x.k} className="grid grid-cols-[120px_1fr] py-3.5 text-[15px]">
                <dt className={`${serif} font-semibold`}>{x.k}</dt>
                <dd className="text-slate-600">{x.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <TrustStrip lang={lang} />
      <CareerTimeline lang={lang} />
      <CommunitySection lang={lang} />
      <ValuesSection lang={lang} go={go} />
      <ProcessSection lang={lang} />
      <ReviewsSection lang={lang} reviews={reviews} />
      <section className="mx-auto max-w-6xl px-6 pb-24">
        <Eyebrow>OFFICE</Eyebrow>
        <Title>{a.officeTitle}</Title>
        <p className="mt-4 text-[15px] text-slate-600">{a.officeBody}</p>
        <div className="mt-10 grid gap-4 md:grid-cols-[2fr_1fr]">
          <Photo id={P.office2} className="aspect-[16/10] w-full rounded-lg md:aspect-auto md:h-full" sizes="(min-width:768px) 66vw, 100vw" />
          <div className="grid gap-4">
            <Photo id={P.consult} className="aspect-[16/10] w-full rounded-lg" sizes="(min-width:768px) 33vw, 100vw" />
            <Photo id={P.handshake} className="aspect-[16/10] w-full rounded-lg" sizes="(min-width:768px) 33vw, 100vw" />
          </div>
        </div>
      </section>
      <ClosingCta lang={lang} go={go} />
    </>
  );
}

function Services({ lang, go }: SectionProps) {
  const c = copy[lang];
  const s = c.servicesPage;
  return (
    <>
      <PageHero title={s.title} lead={s.lead} photo={P.analytics} />
      <section className="mx-auto max-w-6xl px-6 pt-24">
        <Eyebrow center>{c.intro.eyebrow}</Eyebrow>
        <Title center>{c.intro.title}</Title>
        <ul className="mx-auto mt-10 grid max-w-2xl gap-3 sm:grid-cols-2">
          {c.intro.points.map((p, i) => (
            <li key={p} className={`${i > 3 ? "hidden sm:flex" : "flex"} items-start gap-3 text-[15px] text-slate-700`}>
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rotate-45" style={{ background: TAN }} />
              {p}
            </li>
          ))}
        </ul>
      </section>
      <section className="mx-auto max-w-6xl space-y-24 px-6 py-24">
        {c.services.map((svc, i) => (
          <div key={svc.t} className="relative grid items-center md:grid-cols-2">
            <Photo id={serviceImgs[i]} className={`aspect-[16/11] w-full rounded-lg ${i % 2 ? "md:order-2" : ""}`} sizes="(min-width:768px) 50vw, 100vw" />
            <div className={`relative z-10 -mt-12 rounded-lg bg-white p-8 shadow-[0_20px_40px_-24px_rgba(20,28,48,.35)] sm:p-10 md:mt-0 ${i % 2 ? "md:-mr-16" : "md:-ml-16"}`}>
              <div className={`${serif} text-sm italic`} style={{ color: TAN }}>
                0{i + 1}
              </div>
              <h2 className={`${serif} mt-2 text-[28px] font-semibold`}>{svc.t}</h2>
              <div className={`${serif} mt-2 text-[17px] text-slate-700`}>{svc.h}</div>
              <p className="mt-4 text-[15px] leading-relaxed text-slate-600">{svc.d}</p>
              <dl className="mt-6 grid gap-4 border-y border-slate-200 py-5 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold tracking-widest text-slate-400">{s.who}</dt>
                  <dd className="mt-1 text-[15px] text-slate-700">{s.details[i].who}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold tracking-widest text-slate-400">{s.prep}</dt>
                  <dd className="mt-1 text-[15px] text-slate-700">{s.details[i].prep}</dd>
                </div>
              </dl>
              <div className="mt-7">
                <Pill onClick={() => go("contact")}>{s.ask} →</Pill>
              </div>
            </div>
          </div>
        ))}
      </section>
      <IndustriesSection lang={lang} />
      <CallbackSection lang={lang} />
      <ClosingCta lang={lang} go={go} />
    </>
  );
}

function Tax({ lang, go }: SectionProps) {
  const c = copy[lang];
  const t = c.tax;
  return (
    <>
      <PageHero title={t.title} lead={t.lead} photo={P.taxDesk} />
      <section className={`mx-auto grid gap-14 px-6 py-24 ${SHOW_UPLOAD ? "max-w-6xl lg:grid-cols-2" : "max-w-3xl"}`}>
        <div>
          <Eyebrow>{c.deadlines.eyebrow}</Eyebrow>
          <Title>{c.deadlines.title}</Title>
          <div className="mt-8">
            <Deadlines lang={lang} />
          </div>
          <p className="mt-4 text-sm text-slate-500">{t.note}</p>
        </div>
        {SHOW_UPLOAD && (
        <div className="flex flex-col justify-between rounded-lg p-8 text-white sm:p-10" style={{ background: INK }}>
          <div>
            <div className="text-[11px] font-bold tracking-[0.28em]" style={{ color: "#d9bd94" }}>
              SECURE UPLOAD
            </div>
            <h2 className={`${serif} mt-4 text-2xl font-semibold`}>{c.upload.title}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-white/75">{c.upload.lead}</p>
            <ul className="mt-6 hidden space-y-2.5 text-[14.5px] text-white/80 sm:block">
              {c.upload.steps.map((s, i) => (
                <li key={s.t}>
                  {i + 1}. {s.t} — {s.d}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-8">
            <Pill onClick={() => go("upload")}>{c.upload.title} →</Pill>
          </div>
        </div>
        )}
      </section>
      <TaxResources lang={lang} />
      <section style={{ background: "#f7f4ef" }}>
        <div className="mx-auto max-w-3xl px-6 py-24">
          <Eyebrow center>FAQ</Eyebrow>
          <Title center>{t.faqTitle}</Title>
          <div className="mt-10 space-y-3">
            {t.faq.map((f) => (
              <details key={f.q} className="group rounded-lg bg-white px-7 py-5">
                <summary className={`${serif} flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-semibold`}>
                  {f.q}
                  <span className="text-2xl font-light transition group-open:rotate-45" style={{ color: TAN }}>
                    +
                  </span>
                </summary>
                <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <BlogSection lang={lang} />
      <ClosingCta lang={lang} go={go} />
    </>
  );
}

function Checklist({ items }: { items: readonly string[] }) {
  return (
    <ul className="mt-6 space-y-3.5">
      {items.map((x) => (
        <li key={x} className="flex items-start gap-3 text-[15px] text-slate-700">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] text-white" style={{ background: TAN }}>
            ✓
          </span>
          {x}
        </li>
      ))}
    </ul>
  );
}

// ckpcpas.com-style resources split by topic, with a dedicated Korea-related tab.
function TaxResources({ lang }: { lang: Lang }) {
  const t = copy[lang].tax;
  const [tab, setTab] = useState(0);
  const cat = t.cats[tab];
  return (
    <section className="border-t border-slate-200">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Eyebrow center>{t.resEyebrow}</Eyebrow>
        <Title center>{t.resTitle}</Title>
        <div className="mt-10 flex flex-wrap justify-center gap-2">
          {t.cats.map((x, i) => (
            <button
              key={x.k}
              onClick={() => setTab(i)}
              className={`${serif} rounded-full border px-6 py-2.5 text-[15px] font-semibold transition`}
              style={i === tab ? { background: INK, borderColor: INK, color: "#fff" } : { borderColor: "#cbd5e1", color: INK }}
            >
              {x.k}
            </button>
          ))}
        </div>
        <p className="mt-6 text-center text-[15px] text-slate-600">{cat.intro}</p>
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <div className="rounded-lg p-8" style={{ background: SKY }}>
            <h3 className={`${serif} text-xl font-semibold`}>{t.checklistLabel}</h3>
            <Checklist items={cat.checklist} />
          </div>
          <div>
            <h3 className={`${serif} text-xl font-semibold`}>{t.guideLabel}</h3>
            <div className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
              {cat.guides.map((g) => (
                <div key={g.t} className="group flex items-start justify-between gap-6 py-5">
                  <div>
                    <div className={`${serif} text-[17px] font-semibold`}>{g.t}</div>
                    <p className="mt-1.5 text-[14.5px] leading-relaxed text-slate-600">{g.d}</p>
                  </div>
                  <span className="mt-1 text-lg transition group-hover:translate-x-1" style={{ color: TAN }}>
                    →
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Upload({ lang, go }: SectionProps) {
  const c = copy[lang];
  const u = c.upload;
  const [sent, setSent] = useState(false);
  const input = "w-full rounded border border-slate-300 bg-white px-4 py-3 text-[15px] outline-none focus:border-[#b08d62]";
  return (
    <>
      <PageHero title={u.title} lead={u.lead} photo={P.signing} />
      <section className="mx-auto max-w-6xl px-6 py-20">
        <Eyebrow center>SECURE UPLOAD</Eyebrow>
        <Title center>{u.stepsTitle}</Title>
        <div className="mt-10 sm:mt-12">
          <Swipe
            desk="md:grid md:grid-cols-3 md:gap-8"
            items={u.steps.map((s, i) => (
            <div key={s.t} className="h-full rounded-lg border border-slate-200 p-6 sm:p-8">
              <span className={`${serif} flex h-12 w-12 items-center justify-center rounded-full border text-xl`} style={{ borderColor: TAN, color: TAN }}>
                {i + 1}
              </span>
              <div className={`${serif} mt-5 text-lg font-semibold`}>{s.t}</div>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{s.d}</p>
            </div>
            ))}
          />
        </div>
      </section>
      <section style={{ background: SKY }}>
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[1.3fr_1fr]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
            }}
            className="rounded-xl bg-white p-8 shadow-sm sm:p-10"
          >
            <h2 className={`${serif} text-2xl font-semibold`}>{u.boxTitle}</h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <input className={input} placeholder={u.name} />
              <select className={input} aria-label={u.year} defaultValue="">
                <option value="" disabled>
                  {u.year}
                </option>
                {u.years.map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
              <select className={input} aria-label={u.kind} defaultValue="">
                <option value="" disabled>
                  {u.kind}
                </option>
                {u.kinds.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </div>
            <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 px-6 py-12 text-center hover:border-[#b08d62]">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke={TAN} strokeWidth="1.5" aria-hidden>
                <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className={`${serif} mt-4 text-[16px] font-semibold`}>{u.drop}</span>
              <span className="mt-1 text-xs text-slate-500">{u.dropSub}</span>
              <input type="file" multiple className="hidden" />
            </label>
            <button type="submit" className={`${serif} mt-5 w-full rounded py-4 font-semibold text-white hover:opacity-90`} style={{ background: TAN }}>
              {u.submit}
            </button>
            {sent && <p className="mt-3 text-xs text-slate-500">{u.sent}</p>}
          </form>
          <div className="space-y-6">
            <div className="rounded-xl p-8 text-white" style={{ background: INK }}>
              <div className="flex items-center gap-3">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#d9bd94" strokeWidth="1.6" aria-hidden>
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V8a4 4 0 118 0v3" />
                </svg>
                <h3 className={`${serif} text-lg font-semibold`}>{u.securityTitle}</h3>
              </div>
              <ul className="mt-4 space-y-2.5 text-[14.5px] text-white/80">
                {u.security.map((x) => (
                  <li key={x}>· {x}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-white p-8">
              <h3 className={`${serif} text-lg font-semibold`}>{u.checklistTitle}</h3>
              <Checklist items={c.tax.checklist} />
              <button onClick={() => go("tax")} className={`${serif} mt-6 text-sm font-semibold italic`} style={{ color: TAN }}>
                {u.checklistMore} →
              </button>
            </div>
          </div>
        </div>
      </section>
      <ClosingCta lang={lang} go={go} />
    </>
  );
}

// Admin mockup: shows the client how they would add, hide and delete reviews themselves.
// State lives in the root component only; nothing is sent or stored.
function Admin({
  lang,
  go,
  reviews,
  setReviews,
}: SectionProps & { reviews: ReviewItem[]; setReviews: (r: ReviewItem[]) => void }) {
  const a = copy[lang].admin;
  const today = new Date();
  const thisMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const [q, setQ] = useState("");
  const [name, setName] = useState("");
  const [kind, setKind] = useState("");
  const [month, setMonth] = useState(thisMonth);
  const [stars, setStars] = useState(5);
  const [added, setAdded] = useState(false);
  const input = "w-full rounded border border-slate-300 bg-white px-4 py-3 text-[15px] outline-none focus:border-[#b08d62]";
  const label = "mb-1.5 block text-xs font-semibold text-slate-500";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!q.trim() || !name.trim()) return;
    const [y, m] = (month || thisMonth).split("-");
    const r = [kind.trim(), a.month(y, m)].filter(Boolean).join(" · ");
    setReviews([{ q: q.trim(), a: name.trim(), r, stars }, ...reviews]);
    setQ("");
    setName("");
    setKind("");
    setStars(5);
    setAdded(true);
  };

  const update = (i: number, patch: Partial<ReviewItem> | null) =>
    setReviews(patch === null ? reviews.filter((_, j) => j !== i) : reviews.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <section className="bg-slate-50">
      <div className="mx-auto max-w-5xl px-6 py-12 sm:py-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block rounded-full px-3 py-1 text-[11px] font-bold tracking-wider text-white" style={{ background: INK }}>
              {a.badge}
            </span>
            <h1 className={`${serif} mt-3 text-3xl font-semibold`}>{a.title}</h1>
          </div>
          <Pill outline onClick={() => go("home")}>
            {a.view} →
          </Pill>
        </div>
        <p className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{a.demoNote}</p>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
          <form onSubmit={submit} className="h-fit rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
            <h2 className={`${serif} text-xl font-semibold`}>{a.formTitle}</h2>
            <div className="mt-5 space-y-4">
              <div>
                <label className={label} htmlFor="adm-q">{a.quote}</label>
                <textarea id="adm-q" required rows={5} value={q} onChange={(e) => setQ(e.target.value)} placeholder={a.quotePh} className={input} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={label} htmlFor="adm-name">{a.name}</label>
                  <input id="adm-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder={a.namePh} className={input} />
                </div>
                <div>
                  <label className={label} htmlFor="adm-kind">{a.kind}</label>
                  <input id="adm-kind" value={kind} onChange={(e) => setKind(e.target.value)} placeholder={a.kindPh} className={input} />
                </div>
                <div>
                  <label className={label} htmlFor="adm-date">{a.date}</label>
                  <input id="adm-date" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={input} />
                </div>
                <div>
                  <span className={label}>{a.stars}</span>
                  <div className="flex h-[50px] items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setStars(n)}
                        aria-label={`${n}`}
                        className="text-2xl leading-none"
                        style={{ color: n <= stars ? TAN : "#cbd5e1" }}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <button type="submit" className={`${serif} mt-6 w-full rounded py-3.5 font-semibold text-white hover:opacity-90`} style={{ background: TAN }}>
              {a.add}
            </button>
            {added && <p className="mt-3 text-sm text-emerald-700">{a.added}</p>}
          </form>

          <div>
            <h2 className={`${serif} text-xl font-semibold`}>
              {a.listTitle} <span className="text-base font-normal text-slate-400">({reviews.length})</span>
            </h2>
            <ul className="mt-4 space-y-3">
              {reviews.map((r, i) => (
                <li key={`${r.a}-${i}`} className={`rounded-lg bg-white p-5 ring-1 ring-slate-200 ${r.hidden ? "opacity-60" : ""}`}>
                  <div className="flex items-start justify-between gap-3">
                    <Stars n={r.stars} />
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${r.hidden ? "bg-slate-100 text-slate-500" : "bg-emerald-50 text-emerald-700"}`}
                    >
                      {r.hidden ? a.hiddenL : a.shown}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-3 text-[14.5px] leading-relaxed text-slate-700">“{r.q}”</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      <span className="font-semibold text-slate-700">{r.a}</span> · {r.r}
                    </span>
                    <span className="flex gap-3">
                      <button type="button" onClick={() => update(i, { hidden: !r.hidden })} className="font-semibold hover:text-slate-900">
                        {r.hidden ? a.show : a.hide}
                      </button>
                      <button type="button" onClick={() => update(i, null)} className="font-semibold text-red-600 hover:text-red-800">
                        {a.remove}
                      </button>
                    </span>
                  </div>
                </li>
              ))}
              {reviews.length === 0 && <li className="rounded-lg bg-white p-5 text-sm text-slate-500 ring-1 ring-slate-200">{a.empty}</li>}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

// Recreates how a Calendly free-plan inline embed looks on the page (basic plan), so the client
// can compare it with the premium booking screen. Calendly's own UI is English and uses its default
// blue on the free plan; only the event name and description are the CPA's own text.
const CAL_BLUE = "#006bff";
const CAL_TIMES = ["9:00am", "10:00am", "11:00am", "1:30pm", "3:00pm", "4:30pm"];
const CAL_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const CAL_WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function CalendlyMock({ lang }: { lang: Lang }) {
  // "Today" comes from the visitor's clock, so it is set after mount (the server's date can differ).
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    const d = new Date();
    setToday(new Date(d.getFullYear(), d.getMonth(), d.getDate()));
  }, []);
  const [offset, setOffset] = useState(0); // months from the current month
  const [picked, setPicked] = useState<Date | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [step, setStep] = useState<"pick" | "details" | "done">("pick");

  const base = today ?? new Date(2026, 11, 1);
  const first = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(first.getDay()).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1))];
  const available = (d: Date) => !!today && d > today && d.getDay() !== 0 && d.getDay() !== 6;
  const same = (a: Date | null, b: Date) => !!a && a.getTime() === b.getTime();
  const longDate = (d: Date) => `${CAL_WEEKDAYS[d.getDay()]}, ${CAL_MONTHS[d.getMonth()]} ${d.getDate()}`;

  const title = lang === "ko" ? "무료 상담 (30분)" : "Free Consultation (30 min)";
  const desc =
    lang === "ko"
      ? "첫 상담은 무료입니다. 상황을 듣고 필요한 업무와 예상 비용을 안내해 드립니다. 예약 후 회계사가 직접 전화드립니다."
      : "Your first consultation is free. We listen first, then explain the work needed and the expected fee.";

  const field = "mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-3 text-[15px] outline-none focus:border-[#006bff]";

  return (
    <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-white font-sans text-[#1a1a1a] shadow-[0_1px_8px_rgba(0,0,0,.08)]" style={{ fontFamily: "Helvetica, Arial, sans-serif" }}>
      {/* Free-plan branding ribbon */}
      <div className="pointer-events-none absolute right-[-44px] top-[18px] z-10 w-[170px] rotate-45 py-1 text-center leading-none text-white" style={{ background: "#505960" }}>
        <div className="text-[7px] font-bold tracking-[0.12em]">POWERED BY</div>
        <div className="text-[12px] font-bold">Calendly</div>
      </div>

      <div className="grid md:grid-cols-[300px_1fr]">
        {/* Event details */}
        <div className="border-b border-slate-200 p-6 md:border-b-0 md:border-r md:p-7">
          {step === "details" && (
            <button
              onClick={() => setStep("pick")}
              aria-label="back"
              className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 text-xl"
              style={{ color: CAL_BLUE }}
            >
              ←
            </button>
          )}
          <div className="text-[15px] font-semibold text-slate-500">Yohan Kim, CPA</div>
          <div className="mt-1.5 text-[24px] font-bold leading-tight">{title}</div>
          <div className="mt-5 space-y-3 text-[15px] font-semibold text-slate-500">
            <div className="flex items-center gap-2.5">
              <span aria-hidden>🕒</span> 30 min
            </div>
            <div className="flex items-center gap-2.5">
              <span aria-hidden>📞</span> Phone call
            </div>
            {picked && time && (
              <div className="flex items-start gap-2.5">
                <span aria-hidden>📅</span>
                <span>
                  {time} – {longDate(picked)}, {picked.getFullYear()}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2.5">
              <span aria-hidden>🌐</span> Pacific Time - US &amp; Canada
            </div>
          </div>
          <p className="mt-5 text-[14px] leading-relaxed text-slate-600">{desc}</p>
          <div className="mt-8 text-[13px]" style={{ color: CAL_BLUE }}>
            Cookie settings
          </div>
        </div>

        {/* Right side */}
        <div className="p-6 md:p-7">
          {step === "pick" && (
            <>
              <div className="text-[20px] font-bold">Select a Date &amp; Time</div>
              <div className="mt-5 flex flex-col gap-6 lg:flex-row">
                <div className="flex-1">
                  <div className="flex items-center justify-center gap-6">
                    <button
                      onClick={() => setOffset((o) => Math.max(0, o - 1))}
                      disabled={offset === 0}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-lg disabled:text-slate-300"
                      style={offset === 0 ? undefined : { color: CAL_BLUE, background: "rgba(0,107,255,.065)" }}
                      aria-label="previous month"
                    >
                      ‹
                    </button>
                    <div className="w-40 text-center text-[15px]">
                      {CAL_MONTHS[first.getMonth()]} {first.getFullYear()}
                    </div>
                    <button
                      onClick={() => setOffset((o) => Math.min(2, o + 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-lg"
                      style={{ color: CAL_BLUE, background: "rgba(0,107,255,.065)" }}
                      aria-label="next month"
                    >
                      ›
                    </button>
                  </div>
                  <div className="mt-5 grid grid-cols-7 text-center text-[11px] font-semibold text-slate-500">
                    {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((w) => (
                      <div key={w}>{w}</div>
                    ))}
                  </div>
                  <div className="mt-2 grid grid-cols-7 gap-y-1.5 text-center">
                    {cells.map((d, i) =>
                      d === null ? (
                        <div key={`e${i}`} />
                      ) : available(d) ? (
                        <button
                          key={d.getTime()}
                          onClick={() => {
                            setPicked(d);
                            setTime(null);
                          }}
                          className="mx-auto flex h-11 w-11 items-center justify-center rounded-full text-[15px] font-bold"
                          style={same(picked, d) ? { background: CAL_BLUE, color: "#fff" } : { color: CAL_BLUE, background: "rgba(0,107,255,.065)" }}
                        >
                          {d.getDate()}
                        </button>
                      ) : (
                        <div key={d.getTime()} className="relative mx-auto flex h-11 w-11 items-center justify-center text-[15px] text-slate-400">
                          {d.getDate()}
                          {d.getTime() === today?.getTime() && <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-slate-400" />}
                        </div>
                      ),
                    )}
                  </div>
                  <div className="mt-6 text-[14px] font-semibold">Time zone</div>
                  <div className="mt-1 text-[14px] text-slate-600">🌐 Pacific Time - US &amp; Canada ▾</div>
                </div>

                {picked && (
                  <div className="lg:w-[220px]">
                    <div className="text-[15px]">{longDate(picked)}</div>
                    <div className="mt-4 max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
                      {CAL_TIMES.map((t) =>
                        time === t ? (
                          <div key={t} className="grid grid-cols-2 gap-2">
                            <div className="flex h-[52px] items-center justify-center rounded text-[15px] font-bold text-white" style={{ background: "#666a73" }}>
                              {t}
                            </div>
                            <button onClick={() => setStep("details")} className="h-[52px] rounded text-[15px] font-bold text-white" style={{ background: CAL_BLUE }}>
                              Next
                            </button>
                          </div>
                        ) : (
                          <button
                            key={t}
                            onClick={() => setTime(t)}
                            className="h-[52px] w-full rounded border text-[15px] font-bold hover:border-2"
                            style={{ color: CAL_BLUE, borderColor: "rgba(0,107,255,.5)" }}
                          >
                            {t}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {step === "details" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setStep("done");
              }}
              className="max-w-md"
            >
              <div className="text-[20px] font-bold">Enter Details</div>
              <label className="mt-6 block text-[14px] font-bold">
                Name *
                <input className={field} required />
              </label>
              <label className="mt-5 block text-[14px] font-bold">
                Email *
                <input className={field} type="email" required />
              </label>
              <div className="mt-3">
                <span className="rounded-full border px-4 py-1.5 text-[13px] font-semibold" style={{ color: CAL_BLUE, borderColor: CAL_BLUE }}>
                  Add Guests
                </span>
              </div>
              <label className="mt-5 block text-[14px] font-bold">
                Please share anything that will help prepare for our meeting.
                <textarea className={`${field} h-24`} />
              </label>
              <p className="mt-5 text-[12px] leading-relaxed text-slate-500">
                By proceeding, you confirm that you have read and agree to Calendly&apos;s Terms of Use and Privacy Notice.
              </p>
              <button type="submit" className="mt-5 rounded-full px-6 py-3 text-[15px] font-bold text-white" style={{ background: CAL_BLUE }}>
                Schedule Event
              </button>
            </form>
          )}

          {step === "done" && picked && time && (
            <div className="py-6 text-center">
              <div className="text-[20px] font-bold">
                <span className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full text-[15px] text-white" style={{ background: "#038164" }}>
                  ✓
                </span>
                You are scheduled
              </div>
              <p className="mt-2 text-[15px] text-slate-600">A calendar invitation has been sent to your email address.</p>
              <div className="mx-auto mt-6 max-w-sm rounded-lg border border-slate-200 p-5 text-left text-[15px]">
                <div className="font-bold">{title}</div>
                <div className="mt-2 text-slate-600">
                  {time}, {longDate(picked)}, {picked.getFullYear()}
                </div>
                <div className="mt-1 text-slate-600">Pacific Time - US &amp; Canada</div>
              </div>
              <p className="mt-5 text-[13px] text-slate-400">{lang === "ko" ? "(시안이라 실제 예약은 되지 않습니다)" : "(Mockup — no booking is made.)"}</p>
              <button
                onClick={() => {
                  setStep("pick");
                  setPicked(null);
                  setTime(null);
                }}
                className="mt-3 text-[14px] font-semibold"
                style={{ color: CAL_BLUE }}
              >
                {lang === "ko" ? "처음으로" : "Start over"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Contact({ lang }: { lang: Lang }) {
  const c = copy[lang];
  const k = c.contact;
  const [day, setDay] = useState<number | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  const input = "w-full rounded border border-slate-300 bg-white px-4 py-3.5 text-[15px] outline-none focus:border-[#b08d62]";
  const cards = [
    { t: k.cards.visit, v: ADDRESS, href: `https://maps.google.com/?q=${encodeURIComponent(ADDRESS)}`, d: "M10 18s6-5.5 6-10a6 6 0 10-12 0c0 4.5 6 10 6 10zM10 10a2 2 0 100-4 2 2 0 000 4z" },
    { t: k.cards.call, v: PHONE, href: PHONE_HREF, d: "M3 5a2 2 0 012-2h2l2 5-2.5 1.5a11 11 0 005 5L13 12l5 2v2a2 2 0 01-2 2A15 15 0 013 5z" },
    { t: k.cards.mail, v: EMAIL, href: `mailto:${EMAIL}`, d: "M3 6h14v9H3zM3 6l7 5 7-5" },
  ];

  return (
    <>
      <PageHero title={k.title} lead={k.lead} photo={P.handshake} />

      <section className="relative z-10 mx-auto -mt-12 max-w-6xl px-6">
        <div className="grid gap-px overflow-hidden rounded-lg bg-slate-200 shadow-[0_20px_50px_-24px_rgba(20,28,48,.4)] md:grid-cols-3">
          {cards.map((x) => (
            <a key={x.t} href={x.href} target={x.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="flex items-center gap-4 bg-white px-7 py-7 hover:bg-slate-50">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full" style={{ background: "#f4ece2", color: TAN }}>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <path d={x.d} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold tracking-widest text-slate-400">{x.t}</span>
                <span className={`${serif} block truncate font-semibold`}>{x.v}</span>
              </span>
            </a>
          ))}
        </div>
      </section>

      {BOOKING === "calendly" && (
        <section className="mx-auto max-w-6xl px-6 pt-20">
          <h2 className={`${serif} text-2xl font-semibold`}>{k.bookTitle}</h2>
          <div className="mt-6">
            <CalendlyMock lang={lang} />
          </div>
          <p className="mt-3 text-sm text-slate-500">{k.calendlyNote}</p>
        </section>
      )}

      <section className={`mx-auto grid gap-8 px-6 py-20 ${BOOKING === "custom" ? "max-w-6xl lg:grid-cols-2" : "max-w-3xl"}`}>
        {BOOKING === "custom" && (
        <div className="rounded-lg border border-slate-200 p-8">
          <h2 className={`${serif} text-2xl font-semibold`}>{k.bookTitle}</h2>
          <p className="mt-2 text-sm text-slate-500">{k.bookNote}</p>
          <div className="mt-7 grid grid-cols-5 gap-2">
            {k.days.map((d, i) => (
              <button
                key={d}
                onClick={() => setDay(i)}
                className={`rounded border py-3.5 text-sm font-semibold ${day === i ? "text-white" : "border-slate-300 text-slate-700 hover:border-[#1c2a3a]"}`}
                style={day === i ? { background: INK, borderColor: INK } : undefined}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {k.times.map((t) => (
              <button
                key={t}
                onClick={() => setTime(t)}
                className={`rounded border py-3 text-sm ${time === t ? "text-white" : "border-slate-300 text-slate-700 hover:border-[#1c2a3a]"}`}
                style={time === t ? { background: TAN, borderColor: TAN } : undefined}
              >
                {t}
              </button>
            ))}
          </div>
          <p className="mt-5 text-sm font-medium">{day !== null && time ? k.picked(k.days[day], time) : k.pick}</p>
        </div>
        )}

        <form onSubmit={onSubmit} className="rounded-lg p-8" style={{ background: SKY }}>
          <h2 className={`${serif} text-2xl font-semibold`}>{k.formTitle}</h2>
          <div className="mt-7 grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <input className={input} placeholder={k.name} />
              <input className={input} placeholder={k.phone} type="tel" />
            </div>
            <select className={input} defaultValue="">
              <option value="" disabled>
                {k.topic}
              </option>
              {c.services.map((s) => (
                <option key={s.t}>{s.t}</option>
              ))}
            </select>
            <textarea className={`${input} h-32`} placeholder={k.message} />
            <button type="submit" className={`${serif} rounded py-4 font-semibold text-white hover:opacity-90`} style={{ background: TAN }}>
              {k.submit}
            </button>
            {sent && <p className="text-sm text-amber-800">{c.callback.sent}</p>}
          </div>
        </form>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <iframe title="map" src={MAP_SRC} className="h-[420px] w-full rounded-lg border border-slate-200" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        <p className="mt-3 text-sm text-slate-500">{k.hours}</p>
      </section>
    </>
  );
}

function Footer({ lang, go }: { lang: Lang; go: (p: Page) => void }) {
  const c = copy[lang];
  const f = c.footer;
  const head = `${serif} text-[14px] font-semibold text-white sm:text-[15px]`;
  const list = "mt-3 space-y-2 text-[13px] sm:mt-5 sm:space-y-2.5 sm:text-sm";
  return (
    // Mobile: bottom padding equals the fixed call/book bar, so no white gap shows under the footer.
    <footer style={{ background: INK }} className="pb-[calc(52px+env(safe-area-inset-bottom))] text-slate-400 sm:pb-0">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-6 py-10 sm:py-16 md:gap-12 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr]">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-3">
            <Logo light />
            <span>
              <span className={`${serif} block text-[17px] font-semibold text-white sm:text-[18px]`}>{c.brand}</span>
              <span className="block text-[10px] font-semibold tracking-[0.24em]">{c.brandSub}</span>
            </span>
          </div>
          <p className="mt-6 hidden text-sm leading-relaxed sm:block">{f.about}</p>
        </div>
        <div>
          <div className={head}>{f.cols.services}</div>
          <ul className={list}>
            {c.services.map((s) => (
              <li key={s.t}>
                <button onClick={() => go("services")} className="text-left hover:text-white">
                  {s.t}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className={head}>{f.cols.info}</div>
          <ul className={list}>
            {(["about", "tax", "contact"] as const).map((p) => (
              <li key={p}>
                <button onClick={() => go(p)} className="text-left hover:text-white">
                  {c.nav[p]}
                </button>
              </li>
            ))}
            {SHOW_UPLOAD && (
              <li>
                <button onClick={() => go("upload")} className="text-left hover:text-white">
                  {c.util.portal}
                </button>
              </li>
            )}
          </ul>
        </div>
        <div className="col-span-2 border-t border-white/10 pt-6 md:col-span-1 md:border-0 md:pt-0">
          <div className={head}>{f.cols.contact}</div>
          <ul className={list}>
            <li>{ADDRESS}</li>
            <li className="flex flex-wrap gap-x-4 gap-y-2 sm:block sm:space-y-2.5">
              <a href={PHONE_HREF} className="block font-semibold text-white/90 hover:text-white sm:font-normal sm:text-slate-400">
                {PHONE}
              </a>
              <a href={`mailto:${EMAIL}`} className="block hover:text-white">
                {EMAIL}
              </a>
            </li>
            <li>{c.util.hours}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl space-y-1.5 px-6 py-5 text-[11px] leading-relaxed sm:space-y-2 sm:py-6 sm:text-xs">
          <p>{f.disclaimer}</p>
          <p>
            {f.copy}
            <button onClick={() => go("admin")} className="ml-3 underline-offset-2 hover:text-white hover:underline">
              {c.admin.link}
            </button>
          </p>
        </div>
      </div>
    </footer>
  );
}
