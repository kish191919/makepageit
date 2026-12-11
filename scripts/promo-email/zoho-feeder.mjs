// Keeps Zoho's Outbox topped up from a day-by-day send plan.
//
// Why this exists: Zoho Mail (Lite) holds only about 50 pending scheduled
// mails. On 2026-11-10 the first 51 API-scheduled mails went to the Outbox and
// every one after that was silently saved to Drafts (the API still answered
// 200 with isSchedule:true), so they never went out. Instead of scheduling a
// whole week at once, this keeps at most CAP mails in the Outbox and adds the
// next ones in time order as earlier ones send. Run it every ~10 minutes
// (launchd), it exits quickly when there is nothing to do.
//
// Commands (plan.json is self-contained: each entry carries its subject + html):
//   build  --plan=<plan.json> --emails=<a.json>[,b.json] --days=2026-11-19,2026-11-20
//          [--per-day=100] [--interval=120] [--start=10:00] [--cutoff=15:00] [--only=<addresses.txt>]
//   add    --plan=<plan.json> --emails=<new.json> [--only=...]   append, filling days that have < per-day first
//   run    --plan=<plan.json> [--dry]                           one feeding pass
//   status --plan=<plan.json>
//   resume --plan=<plan.json>                                   clear a halt after fixing its cause
//   rebalance --plan=<plan.json> --per-day=150 [--interval=120] [--from=YYYY-MM-DD] [--dry]
//          re-spread pending + missed mail from today on at a new daily count
//
// Slots are wall-clock in each recipient's own time zone (from `region`):
// each day, every time zone starts at --start and goes every --interval seconds.
// If the Mac was asleep and a slot has passed, the rest of that day shifts later
// (still --interval apart) up to --cutoff local time; anything past that is
// marked "missed" and reported, never sent late at night.
// Needs ZOHO_CLIENT_ID / ZOHO_CLIENT_SECRET / ZOHO_REFRESH_TOKEN (node --env-file=...).

import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const ACCOUNTS = process.env.ZOHO_ACCOUNTS_URL ?? "https://accounts.zoho.com";
const MAIL_API = process.env.ZOHO_MAIL_API ?? "https://mail.zoho.com";
const OUTBOX = process.env.ZOHO_OUTBOX_FOLDER_ID ?? "7644173000000008015";
const DRAFTS = process.env.ZOHO_DRAFTS_FOLDER_ID ?? "7644173000000008009";
const SENT = process.env.ZOHO_SENT_FOLDER_ID ?? "7644173000000008012";
const CAP = Number(process.env.PROMO_OUTBOX_CAP ?? 45);          // pending scheduled mails kept in Outbox
const PER_HOUR = Number(process.env.PROMO_SCHEDULE_PER_HOUR ?? 40); // API schedule calls per rolling hour
const FROM_NAME = process.env.PROMO_FROM_NAME ?? "Danny Ki | 메이크페이지잇";
const SUPPRESS = process.env.PROMO_SUPPRESS_FILE ?? "";            // optional opt-out list, one address per line

const REGION_TZ = {
  남가주: "America/Los_Angeles", 북가주: "America/Los_Angeles", 캘리포니아: "America/Los_Angeles",
  시애틀: "America/Los_Angeles", 워싱턴주: "America/Los_Angeles", 오레곤: "America/Los_Angeles", 라스베가스: "America/Los_Angeles", 라스베이거스: "America/Los_Angeles", 샌디에이고: "America/Los_Angeles",
  워싱턴DC: "America/New_York", 뉴욕: "America/New_York", 뉴저지: "America/New_York", "뉴욕/뉴저지": "America/New_York", 애틀랜타: "America/New_York",
  필라델피아: "America/New_York", 보스턴: "America/New_York", 플로리다: "America/New_York",
  시카고: "America/Chicago", 텍사스: "America/Chicago", 달라스: "America/Chicago", 휴스턴: "America/Chicago",
  덴버: "America/Denver", 하와이: "Pacific/Honolulu",
};

const [cmd, ...rest] = process.argv.slice(2);
const args = Object.fromEntries(rest.filter((a) => a.startsWith("--")).map((a) => {
  const [k, ...v] = a.slice(2).split("=");
  return [k, v.length ? v.join("=") : true];
}));
const planPath = args.plan ? path.resolve(String(args.plan)) : null;
const stamp = () => new Date().toLocaleString("sv-SE", { timeZone: "America/New_York" }) + " ET";
const log = (...m) => console.log(stamp(), ...m);
const die = (msg) => { console.error(stamp(), `✗ ${msg}`); process.exit(1); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (!planPath) die("--plan=<plan.json> is required");

// ---------- time: "YYYY-MM-DD HH:MM" wall-clock in a zone <-> epoch ms ----------
function parts(epoch, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
    .formatToParts(new Date(epoch)).map((x) => [x.type, x.value]));
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second };
}
function toEpoch(wall, tz) {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(wall);
  if (!m) throw new Error(`bad wall time ${wall}`);
  const naive = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  let t = naive;
  for (let i = 0; i < 3; i++) { const p = parts(t, tz); t = naive - (Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - t); }
  return t;
}
const pad = (n) => String(n).padStart(2, "0");
function toWall(epoch, tz) { const p = parts(epoch, tz); return `${p.y}-${pad(p.mo)}-${pad(p.d)} ${pad(p.h)}:${pad(p.mi)}`; }
function addMinutes(wall, min) { // naive wall-clock arithmetic (fine away from DST switches)
  const [d, t] = wall.split(" "); const [y, mo, da] = d.split("-").map(Number); const [h, mi] = t.split(":").map(Number);
  const x = new Date(Date.UTC(y, mo - 1, da, h, mi) + min * 60_000);
  return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())} ${pad(x.getUTCHours())}:${pad(x.getUTCMinutes())}`;
}
const zohoTime = (wall) => { const [d, t] = wall.split(" "); const [y, mo, da] = d.split("-"); return `${mo}/${da}/${y} ${t}:00`; };

// ---------- plan file ----------
const loadPlan = () => JSON.parse(readFileSync(planPath, "utf8"));
function savePlan(plan) { const tmp = planPath + ".tmp"; writeFileSync(tmp, JSON.stringify(plan, null, 1)); renameSync(tmp, planPath); }
function tzFor(region) { const tz = REGION_TZ[region]; if (!tz) die(`No time zone for region "${region}" — add it to REGION_TZ.`); return tz; }

function readEmails(files, onlyFile) {
  const only = onlyFile ? new Set(readFileSync(String(onlyFile), "utf8").split(/\r?\n/).map((s) => s.trim().toLowerCase()).filter(Boolean)) : null;
  const out = [];
  for (const f of String(files).split(",")) {
    const src = path.resolve(f);
    for (const e of JSON.parse(readFileSync(src, "utf8")).emails) if (!only || only.has(e.to.toLowerCase())) out.push({ ...e, source: src });
  }
  return out;
}

function assign(plan, emails) {
  const have = new Set(plan.entries.map((e) => e.key));
  let added = 0; const overflow = [];
  for (const e of emails) {
    const key = e.to.trim().toLowerCase();
    if (have.has(key)) continue;
    const tz = tzFor(e.region);
    const day = plan.days.find((d) => plan.entries.filter((x) => x.day === d).length < plan.perDay);
    if (!day) { overflow.push(e.to); continue; }
    const same = plan.entries.filter((x) => x.day === day && x.tz === tz).map((x) => x.slot).sort();
    // Slots are whole minutes, so place the n-th mail at start + floor(n × interval): an 80 s interval
    // then averages 45/hour (adding interval to the previous slot would round every step down to 1 min).
    const slot = addMinutes(`${day} ${plan.start}`, Math.floor((same.length * plan.intervalSec) / 60));
    plan.entries.push({ key, id: e.id, source: e.source, to: e.to, name: e.name, region: e.region, variant: e.variant, tz, day, slot, subject: e.subject, html: e.html, status: "pending" });
    have.add(key); added++;
  }
  return { added, overflow };
}

// ---------- Zoho ----------
let token;
async function accessToken() {
  if (token && token.exp > Date.now() + 60_000) return token.v;
  const p = new URLSearchParams({ refresh_token: process.env.ZOHO_REFRESH_TOKEN ?? "", grant_type: "refresh_token", client_id: process.env.ZOHO_CLIENT_ID ?? "", client_secret: process.env.ZOHO_CLIENT_SECRET ?? "" });
  const r = await fetch(`${ACCOUNTS}/oauth/v2/token?${p}`, { method: "POST" });
  const b = await r.json().catch(() => ({}));
  if (!r.ok || b.error || !b.access_token) throw new Error(`Zoho token refresh failed: ${r.status} ${b.error ?? ""}`);
  token = { v: b.access_token, exp: Date.now() + (b.expires_in ?? 3600) * 1000 };
  return token.v;
}
async function zoho(method, pathname, body) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${MAIL_API}${pathname}`, { method, headers: { Authorization: `Zoho-oauthtoken ${await accessToken()}`, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch { json = { raw: text.slice(0, 500) }; }
    // A throttled call creates nothing, so retrying it can't double-send.
    if (/THROTTLE/i.test(text) && attempt < 3) { log("throttled — waiting 60s"); await sleep(60_000); continue; }
    return { ok: res.ok && (json?.status?.code ?? 200) < 300, status: res.status, json };
  }
}
async function accountId(plan) {
  if (plan.accountId) return plan.accountId;
  const r = await zoho("GET", "/api/accounts");
  if (!r.ok) throw new Error(`GET /api/accounts ${r.status}`);
  const a = (r.json.data ?? []).find((x) => x.primaryEmailAddress) ?? r.json.data?.[0];
  plan.accountId = String(a.accountId); plan.fromAddress = a.primaryEmailAddress;
  return plan.accountId;
}
async function listFolder(acct, folderId, { stopBefore } = {}) {
  const all = [];
  for (let start = 1; ; start += 200) {
    const r = await zoho("GET", `/api/accounts/${acct}/messages/view?${new URLSearchParams({ folderId, start: String(start), limit: "200" })}`);
    if (!r.ok) throw new Error(`listing folder ${folderId} failed (${r.status}): ${JSON.stringify(r.json).slice(0, 300)}`);
    const page = r.json.data ?? []; all.push(...page);
    // newest first — stop once we're past the time we care about
    if (page.length < 200 || (stopBefore && Math.min(...page.map((m) => +m.receivedTime)) < stopBefore)) break;
    await sleep(1500);
  }
  return all;
}
const unescape = (s) => String(s ?? "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const addressesIn = (s) => (unescape(s).match(/[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? []).map((a) => a.toLowerCase());

function notify(title, message) {
  log(`[알림] ${title}: ${message}`);
  try { execFileSync("osascript", ["-e", `display notification ${JSON.stringify(message)} with title ${JSON.stringify(title)}`]); } catch {}
}
function halt(plan, reason) { plan.halted = { at: new Date().toISOString(), reason }; notify("MAKEPAGEIT 예약 멈춤", reason); }

// ---------- commands ----------
function cmdBuild() {
  if (existsSync(planPath) && !args.force) die(`${planPath} exists — use add, or --force to overwrite`);
  const plan = {
    created: new Date().toISOString(), days: String(args.days).split(","), perDay: Number(args["per-day"] ?? 100),
    intervalSec: Number(args.interval ?? 120), start: String(args.start ?? "10:00"), cutoff: String(args.cutoff ?? "15:00"),
    entries: [], events: [],
  };
  const r = assign(plan, readEmails(args.emails, args.only));
  savePlan(plan);
  console.log(`plan → ${planPath}: ${r.added} entries${r.overflow.length ? `, ${r.overflow.length} didn't fit` : ""}`);
  cmdStatus();
}
function cmdAdd() {
  const plan = loadPlan();
  const r = assign(plan, readEmails(args.emails, args.only));
  plan.events.push({ at: new Date().toISOString(), event: "add", added: r.added, from: String(args.emails) });
  savePlan(plan);
  console.log(`added ${r.added}${r.overflow.length ? `, ${r.overflow.length} didn't fit (all days full)` : ""}`);
  cmdStatus();
}
function cmdStatus() {
  const plan = loadPlan();
  const by = {};
  for (const e of plan.entries) { const k = `${e.day} ${e.tz.split("/")[1]}`; by[k] ??= {}; by[k][e.status] = (by[k][e.status] ?? 0) + 1; by[k].first ??= e.slot.slice(11); by[k].last = e.slot.slice(11); }
  console.table(by);
  const tot = {}; for (const e of plan.entries) tot[e.status] = (tot[e.status] ?? 0) + 1;
  console.log("total:", plan.entries.length, tot, plan.halted ? `\nHALTED: ${plan.halted.reason}` : "", plan.lastRun ? `\nlast run: ${plan.lastRun.at} — ${plan.lastRun.note}` : "");
}
function cmdResume() { const plan = loadPlan(); delete plan.halted; savePlan(plan); console.log("halt cleared"); }

// Re-spread every not-yet-scheduled mail (pending, and missed ones that never
// reached Zoho) over the days from today on at a new --per-day, adding weekdays
// past the plan's last day if needed. Mails already in the Outbox or sent stay
// where they are and count toward their day. Slots that would fall before
// "now + 10 min" or after the cutoff are not used, so today only gets what fits.
function cmdRebalance() {
  const plan = loadPlan();
  const perDay = Number(args["per-day"] ?? plan.perDay);
  const intervalSec = Number(args.interval ?? plan.intervalSec);
  if (!(perDay > 0) || !(intervalSec >= 60)) die("--per-day must be > 0 and --interval >= 60");
  const step = intervalSec / 60;
  const now = Date.now();
  const movable = plan.entries.filter((e) => e.status === "pending" || e.status === "missed")
    .sort((a, b) => toEpoch(a.slot, a.tz) - toEpoch(b.slot, b.tz));
  if (!movable.length) return console.log("nothing to rebalance (no pending/missed mail)");
  const fixed = plan.entries.filter((e) => e.status === "scheduled" || e.status === "sent"); // what occupies a day

  const today = String(args.from ?? toWall(now, "America/Los_Angeles").slice(0, 10));
  const isWeekday = (d) => { const w = new Date(`${d}T12:00:00Z`).getUTCDay(); return w !== 0 && w !== 6; };
  const days = plan.days.filter((d) => d >= today);
  if (!days.includes(today) && isWeekday(today)) days.unshift(today);
  const extendFrom = () => { let d = days.at(-1) ?? today; do { d = addMinutes(`${d} 12:00`, 1440).slice(0, 10); } while (!isWeekday(d)); return d; };

  let queue = movable.slice();
  const moves = []; const perDayCount = {};
  for (let i = 0; queue.length; i++) {
    if (i >= days.length) { if (days.length > 120) die("could not place all mail within 120 days"); days.push(extendFrom()); }
    const day = days[i];
    let room = perDay - fixed.filter((e) => e.day === day).length;
    const last = {}; // tz → latest wall slot already used that day
    for (const e of fixed) if (e.day === day) { const w = e.scheduledFor ?? e.slot; if (!last[e.tz] || w > last[e.tz]) last[e.tz] = w; }
    const rest = [];
    for (const e of queue) {
      if (room <= 0) { rest.push(e); continue; }
      let when = last[e.tz] ? addMinutes(last[e.tz], step) : `${day} ${plan.start}`;
      const earliest = toWall(now + 10 * 60_000, e.tz);
      if (when < earliest) when = earliest;
      if (when.slice(0, 10) !== day || when.slice(11) > plan.cutoff) { rest.push(e); continue; }
      last[e.tz] = when; room--;
      moves.push([e, day, when]); perDayCount[day] = (perDayCount[day] ?? 0) + 1;
    }
    queue = rest;
  }

  console.log(`rebalance ${movable.length} mails at ${perDay}/day, every ${intervalSec}s, ${plan.start}–${plan.cutoff} local:`);
  for (const d of Object.keys(perDayCount).sort()) console.log(`  ${d}: +${perDayCount[d]} (already scheduled/sent that day: ${fixed.filter((e) => e.day === d).length})`);
  if (args.dry) return console.log("dry run — nothing saved");
  for (const [e, day, when] of moves) {
    if (e.status === "missed") { e.note = `${e.note ?? ""} | rebalanced from ${e.slot}`.trim(); e.status = "pending"; }
    e.day = day; e.slot = when;
  }
  plan.perDay = perDay; plan.intervalSec = intervalSec;
  plan.days = [...new Set([...plan.days, ...days])].sort();
  plan.lastOutboxCount = 0; // let the next run look at the Outbox even if it was full
  plan.events.push({ at: new Date().toISOString(), event: "rebalance", perDay, intervalSec, moved: moves.length });
  savePlan(plan);
  cmdStatus();
}

async function cmdRun() {
  const lock = planPath + ".lock";
  if (existsSync(lock) && Date.now() - statSync(lock).mtimeMs < 20 * 60_000) return log("another run is in progress — skip");
  rmSync(lock, { recursive: true, force: true }); mkdirSync(lock);
  try { await feed(); } catch (err) { notify("MAKEPAGEIT 예약 오류", String(err.message ?? err).slice(0, 180)); }
  finally { rmSync(lock, { recursive: true, force: true }); }
}

async function feed() {
  const plan = loadPlan();
  const finish = (note) => { plan.lastRun = { at: new Date().toISOString(), note }; savePlan(plan); log(note); };
  if (plan.halted) return log(`halted since ${plan.halted.at}: ${plan.halted.reason} — fix, then run "resume"`);
  const now = Date.now();
  const scheduled = plan.entries.filter((e) => e.status === "scheduled");
  const pending = plan.entries.filter((e) => e.status === "pending");

  if (!pending.length && !scheduled.length) {
    if (!plan.doneNotified) { plan.doneNotified = true; notify("MAKEPAGEIT 예약 완료", `계획한 ${plan.entries.length}통 처리가 끝났습니다.`); }
    return finish("nothing left to do");
  }
  // Nothing can have changed if the Outbox was full last time and none of ours has come due since.
  if (plan.lastOutboxCount >= CAP && !scheduled.some((e) => e.scheduledEpoch <= now) && !args.force) return log("outbox full, nothing due — skip");

  const acct = await accountId(plan);
  let outbox = await listFolder(acct, OUTBOX);
  const inOutbox = new Set(outbox.map((m) => String(m.messageId)));

  // 1) Reconcile: our scheduled mails that left the Outbox should now be in Sent.
  const left = scheduled.filter((e) => !inOutbox.has(e.messageId));
  const since = Math.min(plan.sentCheckedAt ?? now - 86_400_000, ...left.map((e) => e.scheduledEpoch)) - 3_600_000;
  const sentMsgs = await listFolder(acct, SENT, { stopBefore: since });
  const sentTo = new Map();
  for (const m of sentMsgs) for (const a of addressesIn(m.toAddress)) if (!sentTo.has(a)) sentTo.set(a, m);
  const unexplained = [];
  for (const e of left) {
    const m = sentTo.get(e.key);
    if (m && +m.receivedTime >= Date.parse(e.scheduledAt) - 60_000) { e.status = "sent"; e.sentAt = new Date(+m.receivedTime).toISOString(); }
    else if (e.scheduledEpoch > now + 120_000) unexplained.push(e); // left the Outbox well before its time
  }
  if (unexplained.length) {
    const drafts = await listFolder(acct, DRAFTS);
    const inDrafts = new Set(drafts.map((m) => String(m.messageId)));
    for (const e of unexplained) { e.status = inDrafts.has(e.messageId) ? "drafted" : "vanished"; e.note = `left Outbox before ${e.scheduledFor}`; }
    halt(plan, `${unexplained.length}통이 예약 시간 전에 보낼편지함에서 사라졌습니다 (${unexplained[0].to} 등). 누가 취소했거나 Zoho가 임시보관함으로 옮겼습니다.`);
    return finish("halted while reconciling");
  }
  plan.sentCheckedAt = now;

  // 2) Pending mail whose recipient got mail from us some other way (e.g. a draft sent by hand) or opted out.
  let sup = new Set();
  if (SUPPRESS) {
    try { sup = new Set(readFileSync(SUPPRESS, "utf8").split(/\r?\n/).map((s) => s.trim().toLowerCase()).filter(Boolean)); }
    catch (err) { if (err.code !== "ENOENT") log(`⚠ can't read suppress list ${SUPPRESS}: ${err.code}`); }
  }
  for (const e of pending) {
    if (sup.has(e.key)) { e.status = "skipped"; e.note = "수신거부"; }
    // Skip only a duplicate of this very mail, or any mail to them after the plan was made (e.g. a
    // conversation started). An older, different mail is expected: follow-ups go to people we wrote before.
    else if (sentTo.has(e.key) && (unescape(sentTo.get(e.key).subject) === e.subject || +sentTo.get(e.key).receivedTime >= Date.parse(plan.created))) {
      e.status = "skipped"; e.note = `already sent ${new Date(+sentTo.get(e.key).receivedTime).toISOString()}: ${unescape(sentTo.get(e.key).subject)}`;
    }
  }

  // 3) Top up.
  const recent = plan.entries.filter((e) => e.scheduledAt && now - Date.parse(e.scheduledAt) < 3_600_000).length;
  let room = Math.min(CAP - outbox.length, PER_HOUR - recent);
  const queue = plan.entries.filter((e) => e.status === "pending").sort((a, b) => toEpoch(a.slot, a.tz) - toEpoch(b.slot, b.tz));
  const lastSlot = {}; // `${day}|${tz}` → latest wall time already used
  for (const e of plan.entries) if (e.scheduledFor && ["scheduled", "sent"].includes(e.status)) { const k = `${e.day}|${e.tz}`; if (!lastSlot[k] || e.scheduledFor > lastSlot[k]) lastSlot[k] = e.scheduledFor; }
  const batch = []; const missed = [];
  for (const e of queue) {
    if (room <= 0) break;
    const k = `${e.day}|${e.tz}`;
    let when = e.slot;
    if (lastSlot[k] && when <= lastSlot[k]) when = addMinutes(lastSlot[k], plan.intervalSec / 60);
    const earliest = toWall(now + 6 * 60_000, e.tz);
    if (when < earliest) when = earliest;
    if (when.slice(0, 10) !== e.day || when.slice(11) > plan.cutoff) { e.status = "missed"; e.note = `slot ${e.slot} passed (computer off/asleep?)`; missed.push(e); continue; }
    lastSlot[k] = when; batch.push([e, when]); room--;
  }
  if (missed.length) notify("MAKEPAGEIT 예약 누락", `${missed.length}통이 오늘 ${plan.cutoff} 전에 보낼 수 없어 건너뛰었습니다 (컴퓨터가 꺼져 있었나요?). status로 확인하세요.`);
  if (!batch.length) { plan.lastOutboxCount = outbox.length; return finish(`outbox ${outbox.length}, nothing to add (room ${Math.max(room, 0)}, pending ${queue.length})`); }
  if (args.dry) { for (const [e, w] of batch) log(`would schedule ${w} ${e.tz}  ${e.to}`); return log("dry run — nothing saved"); }

  const from = FROM_NAME ? `"${FROM_NAME}" <${plan.fromAddress}>` : plan.fromAddress;
  const created = [];
  for (const [e, when] of batch) {
    const r = await zoho("POST", `/api/accounts/${acct}/messages`, {
      fromAddress: from, toAddress: e.to, subject: e.subject, content: e.html, mailFormat: "html", encoding: "UTF-8", askReceipt: "no",
      isSchedule: true, scheduleType: 6, timeZone: e.tz, scheduleTime: zohoTime(when),
    });
    if (!r.ok) { e.status = "failed"; e.note = `${r.status} ${JSON.stringify(r.json).slice(0, 300)}`; halt(plan, `예약 API 오류 (${e.to}): ${r.status}`); break; }
    Object.assign(e, { status: "scheduled", scheduledFor: when, scheduledEpoch: toEpoch(when, e.tz), scheduledAt: new Date().toISOString(), messageId: String(r.json.data?.messageId) });
    created.push(e);
    savePlan(plan);
    await sleep(1200);
  }

  // 4) Verify each new one actually sits in the Outbox (a full Zoho queue saves it to Drafts instead).
  await sleep(4000);
  outbox = await listFolder(acct, OUTBOX);
  const ob = new Set(outbox.map((m) => String(m.messageId)));
  const notThere = created.filter((e) => !ob.has(e.messageId));
  if (notThere.length) {
    await sleep(8000);
    outbox = await listFolder(acct, OUTBOX);
    const ob2 = new Set(outbox.map((m) => String(m.messageId)));
    const still = notThere.filter((e) => !ob2.has(e.messageId));
    if (still.length) {
      const inDrafts = new Set((await listFolder(acct, DRAFTS)).map((m) => String(m.messageId)));
      for (const e of still) { e.status = inDrafts.has(e.messageId) ? "drafted" : "vanished"; e.note = "not in Outbox right after scheduling"; }
      halt(plan, `방금 예약한 ${still.length}통이 보낼편지함에 없습니다 (${still.filter((e) => e.status === "drafted").length}통은 임시보관함). Zoho 예약 한도에 걸린 것 같습니다.`);
    }
  }
  plan.lastOutboxCount = outbox.length;
  finish(`scheduled ${created.length} (${created[0]?.scheduledFor} → ${created.at(-1)?.scheduledFor}), outbox now ${outbox.length}`);
}

const commands = { build: cmdBuild, add: cmdAdd, run: cmdRun, status: cmdStatus, resume: cmdResume, rebalance: cmdRebalance };
if (!commands[cmd]) die(`Usage: zoho-feeder.mjs <${Object.keys(commands).join("|")}> --plan=<plan.json> — see the header of this file.`);
await commands[cmd]();
