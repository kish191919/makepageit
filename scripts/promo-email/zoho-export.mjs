// Read-only export of everything Zoho knows about the promo mail, for the master sheet.
//   node --env-file=.env.local scripts/promo-email/zoho-export.mjs [--out=scripts/output/zoho-export.json]
//
// Needs only the scopes the other promo scripts use (ZohoMail.messages.READ, accounts.READ).
// Without folders.READ we can't list folders, so folders are found through searches:
//   - from:<our address>  → Sent + Outbox (scheduled) + Drafts that hold our mail
//   - to:<our address>, mailer-daemon/postmaster, bounce subjects → Inbox / Spam
// Every folder found is then listed in full. Bounce notices are opened (content API)
// to read which recipient failed; replies are matched to recipients by sender.
// Nothing is sent, moved or deleted.

import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const ACCOUNTS = process.env.ZOHO_ACCOUNTS_URL ?? "https://accounts.zoho.com";
const MAIL_API = process.env.ZOHO_MAIL_API ?? "https://mail.zoho.com";
const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => {
  const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : true];
}));
const OUT = path.resolve(args.out ?? path.join(ROOT, "scripts/output/zoho-export.json"));
// The Drafts folder seen in November (where over-limit scheduled mail landed).
const KNOWN_FOLDERS = String(process.env.ZOHO_EXTRA_FOLDERS ?? "7644173000000008009").split(",").filter(Boolean);

const die = (m) => { console.error(`✗ ${m}`); process.exit(1); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let token;
async function accessToken() {
  if (token && token.exp > Date.now() + 60_000) return token.value;
  for (const n of ["ZOHO_CLIENT_ID", "ZOHO_CLIENT_SECRET", "ZOHO_REFRESH_TOKEN"]) if (!process.env[n]) die(`Missing ${n} (run with --env-file=.env.local)`);
  const res = await fetch(`${ACCOUNTS}/oauth/v2/token?${new URLSearchParams({
    refresh_token: process.env.ZOHO_REFRESH_TOKEN, grant_type: "refresh_token",
    client_id: process.env.ZOHO_CLIENT_ID, client_secret: process.env.ZOHO_CLIENT_SECRET,
  })}`, { method: "POST" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) die(`Zoho token request failed: ${res.status} ${body.error ?? ""}`);
  token = { value: body.access_token, exp: Date.now() + (body.expires_in ?? 3600) * 1000 };
  return token.value;
}

async function zoho(pathname) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(`${MAIL_API}${pathname}`, { headers: { Authorization: `Zoho-oauthtoken ${await accessToken()}`, Accept: "application/json" } });
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch { json = { raw: text }; }
    const ok = res.ok && (json?.status?.code ?? 200) < 300;
    if (ok) return json;
    if (/THROTTLE/i.test(text) || res.status === 429) { console.log("  throttled — waiting 60s"); await sleep(60_000); continue; }
    return { error: true, status: res.status, json };
  }
  return { error: true, status: 429 };
}

const unescape = (s) => String(s ?? "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const addrs = (s) => [...new Set((unescape(s).match(/[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? []).map((a) => a.toLowerCase()))];
const gmt = (ms) => (ms ? new Date(Number(ms)).toISOString() : null);

const acct = await zoho("/api/accounts");
if (acct.error) die(`GET /api/accounts failed (${acct.status}): ${JSON.stringify(acct.json).slice(0, 300)}`);
const a = (acct.data ?? []).find((x) => x.primaryEmailAddress) ?? acct.data?.[0];
const accountId = String(a.accountId);
const me = (process.env.ZOHO_FROM ?? a.primaryEmailAddress).toLowerCase();
console.log(`account ${me}`);

// 1) discover folders through searches
const folders = new Map(); // id → {hits: Set(searchKey)}
const searches = [`from:${me}`, `to:${me}`, "from:mailer-daemon", "from:postmaster",
  "subject:Undelivered", "subject:Undeliverable", "subject:Delivery Status Notification", "subject:failure notice",
  "subject:Returned mail", "subject:Mail delivery failed", "entire:수신거부", "entire:unsubscribe"];
for (const searchKey of searches) {
  for (let start = 1; start <= 2000; start += 200) {
    const r = await zoho(`/api/accounts/${accountId}/messages/search?${new URLSearchParams({ searchKey, start: String(start), limit: "200" })}`);
    if (r.error) { console.log(`  search "${searchKey}" failed (${r.status}) — skipped`); break; }
    const page = r.data ?? [];
    for (const m of page) if (m.folderId) { const id = String(m.folderId); if (!folders.has(id)) folders.set(id, new Set()); folders.get(id).add(searchKey); }
    if (page.length < 200) break;
    await sleep(1200);
  }
  await sleep(800);
}
for (const id of KNOWN_FOLDERS) if (!folders.has(id)) folders.set(id, new Set(["known drafts folder"]));
console.log(`folders: ${[...folders].map(([id, s]) => `${id} (${[...s].slice(0, 3).join(" | ")})`).join(", ")}`);

// 2) list every folder in full
const messages = [];
for (const [folderId] of folders) {
  let n = 0;
  for (let start = 1; ; start += 200) {
    const r = await zoho(`/api/accounts/${accountId}/messages/view?${new URLSearchParams({ folderId, start: String(start), limit: "200", includeto: "true" })}`);
    if (r.error) { console.log(`  folder ${folderId} failed at ${start} (${r.status}) — skipped rest`); break; }
    const page = r.data ?? [];
    for (const m of page) messages.push({
      folderId, messageId: String(m.messageId), subject: unescape(m.subject), from: addrs(m.fromAddress ?? m.sender)[0] ?? null,
      to: addrs(m.toAddress), cc: addrs(m.ccAddress), summary: unescape(m.summary ?? "").slice(0, 500),
      sentAt: gmt(m.sentDateInGMT), receivedAt: gmt(m.receivedTime), status: m.status2 ?? m.status ?? null,
    });
    n += page.length;
    if (page.length < 200) break;
    await sleep(1200);
  }
  console.log(`  folder ${folderId}: ${n} messages`);
}

// 3) classify folders: ours (from me) vs incoming; open bounce notices
const BOUNCE_FROM = /^(mailer-daemon|postmaster|mail-daemon|mailerdaemon)@/i;
const BOUNCE_SUBJ = /(undeliver|delivery status notification|delivery has failed|failure notice|returned mail|mail delivery failed|delivery failure|could not be delivered|not delivered|반송|전송 실패|발송 실패)/i;
const isBounce = (m) => (m.from && BOUNCE_FROM.test(m.from)) || BOUNCE_SUBJ.test(m.subject);
const bounces = messages.filter((m) => m.from !== me && isBounce(m));
console.log(`opening ${bounces.length} bounce notices…`);
for (const b of bounces) {
  const r = await zoho(`/api/accounts/${accountId}/folders/${b.folderId}/messages/${b.messageId}/content`);
  const html = r.error ? "" : String(r.data?.content ?? "");
  const text = unescape(html.replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  b.failed = addrs(text).filter((x) => x !== me && !BOUNCE_FROM.test(x) && !/zoho|makepageit\.com$/i.test(x));
  // "Delay" notices are warnings (the server keeps retrying); forward failures are about our own forwarding rule.
  b.kind = /\(delay\)|warning message only|will (continue|retry)/i.test(b.subject + " " + text) ? "delay"
    : /forward failure|could not be forwarded/i.test(b.subject + " " + text) ? "forward" : "bounce";
  const diag = text.match(/Diagnostic-Code:\s*(?:smtp;\s*)?(.{10,300}?)(?=\s+(?:Original-|Final-|Remote-|Action:|Status:|Reporting-|Arrival-|Last-Attempt|Return-Path|Received:|$))/i)
    ?? text.match(/said:\s*(.{10,300}?)\(in reply to/i)
    ?? text.match(/((?:5\d\d|4\d\d)[ -]+\d\.\d+\.\d+\s.{10,240})/)
    ?? text.match(/((?:address|mailbox|user|recipient|domain)[^.]{0,160}(?:not found|unknown|does not exist|doesn't exist|couldn't be found|unavailable|disabled|full|inactive|rejected|no mx)[^.]{0,120})/i);
  b.reason = (diag ? diag[1] : text.slice(0, 240)).trim().slice(0, 300);
  b.text = text.slice(0, 2500);
  await sleep(700);
}

const out = { exportedAt: new Date().toISOString(), account: me, folders: Object.fromEntries([...folders].map(([id, s]) => [id, [...s]])), messages };
await writeFile(OUT, JSON.stringify(out, null, 1));
const ours = messages.filter((m) => m.from === me);
console.log(`\n${messages.length} messages saved → ${OUT}`);
console.log(`  from us: ${ours.length} · incoming: ${messages.length - ours.length} · notices: ${bounces.length} (bounce ${bounces.filter((b) => b.kind === "bounce").length}, delay ${bounces.filter((b) => b.kind === "delay").length}, forward ${bounces.filter((b) => b.kind === "forward").length})`);
