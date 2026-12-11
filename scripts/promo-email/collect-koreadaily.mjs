// Collect the 미주중앙일보 (Korea Daily) business directory outside LA: yp.koreadaily.com.
//   node scripts/promo-email/collect-koreadaily.mjs fetch [--regions=NY,DC,AT] [--delay=2500] [--limit=N]
//   node scripts/promo-email/collect-koreadaily.mjs csv            → scripts/output/koreadaily/korean-biz-koreadaily-<date>.csv
//   node scripts/promo-email/collect-koreadaily.mjs status
//
// Politeness: only /detail pages listed in the public sitemap (robots.txt allows them; it
// disallows /api/, /_next/, /admin/, /test/, /request/), one request at a time, --delay ms
// apart (default 2.5 s), backs off on errors. Resumable: every page is appended to
// scripts/output/koreadaily/pages.jsonl and skipped on the next run.
// The same detail id means different businesses in different regions, so the key is id+bra_code.

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const DIR = path.join(ROOT, "scripts/output/koreadaily");
const PAGES = path.join(DIR, "pages.jsonl");
const BASE = "https://yp.koreadaily.com";
const SITEMAP = `${BASE}/sitemap-businessesOther.xml`;
const UA = "Mozilla/5.0 (compatible; directory-reader/1.0)";
// Region labels: used in the mail ("<region> 한인 업소록") and to pick the time zone.
const REGIONS = {
  NY: { name: "뉴욕/뉴저지", book: "미주중앙일보 뉴욕 업소록" }, DC: { name: "워싱턴DC", book: "미주중앙일보 워싱턴DC 업소록" },
  AT: { name: "애틀랜타", book: "미주중앙일보 애틀랜타 업소록" }, SF: { name: "북가주", book: "미주중앙일보 샌프란시스코 업소록" },
  CH: { name: "시카고", book: "미주중앙일보 시카고 업소록" }, SE: { name: "시애틀", book: "미주중앙일보 시애틀 업소록" },
  DA: { name: "텍사스", book: "미주중앙일보 텍사스 업소록" }, HI: { name: "하와이", book: "미주중앙일보 하와이 업소록" },
  DE: { name: "덴버", book: "미주중앙일보 덴버 업소록" }, VE: { name: "라스베이거스", book: "미주중앙일보 라스베이거스 업소록" },
  SD: { name: "샌디에이고", book: "미주중앙일보 샌디에이고 업소록" },
};

const [cmd = "status", ...rest] = process.argv.slice(2);
const args = Object.fromEntries(rest.filter((a) => a.startsWith("--")).map((a) => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : true]; }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(DIR, { recursive: true });

async function get(url) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html,application/xml" }, signal: AbortSignal.timeout(30_000) });
      if (res.status === 429 || res.status >= 500) { await sleep(30_000 * (attempt + 1)); continue; }
      return { status: res.status, body: await res.text() };
    } catch { await sleep(15_000 * (attempt + 1)); }
  }
  return { status: 0, body: "" };
}

async function sitemapPairs() {
  const cache = path.join(DIR, "sitemap-businessesOther.xml");
  let xml = existsSync(cache) ? readFileSync(cache, "utf8") : "";
  if (!xml) { const r = await get(SITEMAP); if (r.status !== 200) throw new Error(`sitemap ${r.status}`); xml = r.body; writeFileSync(cache, xml); }
  const out = [];
  for (const m of xml.matchAll(/\/detail\/(\d+)\?bra_code=([A-Z]{2})/g)) out.push({ id: m[1], br: m[2] });
  return [...new Map(out.map((p) => [`${p.id}:${p.br}`, p])).values()];
}

// Values sit in the React Server Components payload as \"key\":\"value\" inside a JS string.
function field(html, key) {
  const m = html.match(new RegExp(`\\\\"${key}\\\\":\\\\"((?:[^"\\\\]|\\\\\\\\.)*?)\\\\"`));
  if (!m) return "";
  try { return JSON.parse(`"${m[1].replace(/\\\\/g, "\\")}"`).trim(); } catch { return m[1].trim(); }
}
function parse(html) {
  const email = field(html, "ypl_email") || (html.match(/mailto:([^"?\s]+@[^"?\s]+)/)?.[1] ?? "");
  return {
    kname: field(html, "ypl_kname"), ename: field(html, "ypl_ename"), phone: field(html, "ypl_phone"), addr: field(html, "ypl_addr"),
    homepage: field(html, "ypl_homepage"), email: email.trim(), cat: field(html, "cat_name"), catCode: field(html, "cat_code"),
  };
}

function done() {
  const s = new Set();
  if (existsSync(PAGES)) for (const l of readFileSync(PAGES, "utf8").split("\n")) if (l) { const j = JSON.parse(l); s.add(`${j.id}:${j.br}`); }
  return s;
}

async function cmdFetch() {
  const regions = String(args.regions ?? Object.keys(REGIONS).join(",")).split(",");
  const delay = Number(args.delay ?? 2500);
  const seen = done();
  const todo = (await sitemapPairs()).filter((p) => regions.includes(p.br) && !seen.has(`${p.id}:${p.br}`))
    .sort((a, b) => regions.indexOf(a.br) - regions.indexOf(b.br) || Number(a.id) - Number(b.id));
  const limit = Math.min(todo.length, Number(args.limit ?? Infinity));
  console.log(`${new Date().toISOString()} fetching ${limit} of ${todo.length} remaining pages (${regions.join(",")}), ${delay} ms apart`);
  let emails = 0, errors = 0;
  for (let i = 0; i < limit; i++) {
    const p = todo[i];
    const t0 = Date.now();
    const r = await get(`${BASE}/detail/${p.id}?bra_code=${p.br}`);
    const rec = { id: p.id, br: p.br, status: r.status, at: new Date().toISOString(), ...(r.status === 200 ? parse(r.body) : {}) };
    appendFileSync(PAGES, JSON.stringify(rec) + "\n");
    if (rec.email) emails++;
    if (r.status !== 200) { errors++; if (errors >= 20 && errors > i / 4) { console.log("too many errors — stopping"); break; } }
    if ((i + 1) % 200 === 0) console.log(`${new Date().toISOString()} ${i + 1}/${limit} · emails ${emails} · errors ${errors}`);
    await sleep(Math.max(0, delay - (Date.now() - t0)));
  }
  console.log(`${new Date().toISOString()} done · emails ${emails} · errors ${errors}`);
}

function records() {
  const m = new Map();
  if (existsSync(PAGES)) for (const l of readFileSync(PAGES, "utf8").split("\n")) if (l) { const j = JSON.parse(l); m.set(`${j.id}:${j.br}`, j); }
  return [...m.values()];
}

function cmdStatus() {
  const recs = records(); const total = {};
  for (const r of recs) { const t = (total[r.br] ??= { pages: 0, ok: 0, email: 0 }); t.pages++; if (r.status === 200 && r.kname) t.ok++; if (r.email) t.email++; }
  console.log(JSON.stringify(total, null, 1), "\nall:", recs.length, "pages,", recs.filter((r) => r.email).length, "with email");
}

// Same columns as korean-biz-us-with-email-2026-11-09.csv, so pipeline/1_pool.py can read it.
function cmdCsv() {
  const q = (s) => (/[",\n]/.test(s ?? "") ? `"${String(s).replace(/"/g, '""')}"` : s ?? "");
  const head = ["주", "도시", "업종", "업체명", "영문명", "전화번호", "주소", "이메일", "이메일 출처", "홈페이지 존재여부", "홈페이지 주소", "비고", "업소록 출처", "업소록 ID"];
  const rows = records().filter((r) => r.status === 200 && r.kname && r.email);
  const lines = [head.join(",")];
  for (const r of rows) {
    const m = r.addr.match(/,\s*([^,]+?),?\s+([A-Z]{2})\s+\d{5}(?:-\d{4})?\s*$/);
    lines.push([m?.[2] ?? "", m?.[1] ?? "", r.cat, r.kname, r.ename, r.phone, r.addr, r.email, "업소록 기재",
      r.homepage ? "있음" : "미확인", r.homepage, "", REGIONS[r.br]?.book ?? r.br, `${r.br}:${r.id}`].map(q).join(","));
  }
  const out = path.join(DIR, `korean-biz-koreadaily-${new Date().toISOString().slice(0, 10)}.csv`);
  writeFileSync(out, "﻿" + lines.join("\n") + "\n");
  console.log(`${rows.length} rows with email → ${out}`);
}

if (cmd === "fetch") await cmdFetch();
else if (cmd === "csv") cmdCsv();
else cmdStatus();
