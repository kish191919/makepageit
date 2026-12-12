#!/usr/bin/env python3
"""Verify the email addresses collected by collect-koreadaily.mjs before they enter the pipeline.

    python3 scripts/promo-email/verify-emails.py [pages.jsonl]
      → scripts/output/koreadaily/verified-<date>.csv  (one row per address, verdict + reason)

Checks, without sending anything and without talking to anyone's mail server:
  - format: fixes "info @ x.com", "x,com", "us at a@b.com"; a URL in the email field is no address
  - typo domains (gamil.com …) and old Korean mail services that closed (paran, empas, …)
  - already mailed (local campaigns + Zoho export), bounced before, opted out, duplicates in this file
  - DNS of the domain: NXDOMAIN, null MX, no MX (A only), parked-domain MX, lookup errors
  - history: the bounce rate Zoho recorded for the same domain in earlier campaigns

What it cannot see: whether the mailbox itself still exists. Most earlier bounces were
"no such user" at gmail/yahoo/hotmail/hanmail/naver, which only a mailbox-level check catches.

Verdicts: ok · risky (send only after a mailbox check) · skip (already handled) · invalid
"""
import collections, csv, datetime, glob, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
OUT = f"{ROOT}/scripts/output"
PAGES = sys.argv[1] if len(sys.argv) > 1 else f"{OUT}/koreadaily/pages.jsonl"

TYPO = {"gamil.com", "gmial.com", "gmai.com", "gmail.co", "gmail.con", "gmali.com", "gnail.com", "gmail.cm", "gmaill.com",
        "yaho.com", "yahoo.con", "yahooo.com", "yahoo.co", "yhoo.com", "hotmial.com", "hotmai.com", "hotmail.con", "hotmail.co",
        "hanmial.net", "hanmail.com", "hanmail.ne", "navar.com", "naver.net", "naver.co", "aol.con", "outlook.con", "icloud.con"}
# old Korean webmail services that closed or were merged away; some addresses may still forward
DEAD = {"paran.com", "empas.com", "lycos.co.kr", "freechal.com", "chol.com", "hitel.net", "dreamwiz.com", "kornet.net",
        "korea.com", "netian.com", "hanafos.com", "hanmir.com", "unitel.co.kr", "orgio.net", "nownuri.net"}
OLD_ISP = {"sbcglobal.net", "att.net", "pacbell.net", "aol.com", "verizon.net", "earthlink.net", "juno.com", "netzero.net",
           "roadrunner.com", "charter.net", "cox.net", "comcast.net", "msn.com", "optonline.net", "netscape.net", "bellsouth.net",
           "rcn.com", "twc.com", "rr.com", "frontier.com", "windstream.net", "prodigy.net", "worldnet.att.net"}
FREEMAIL = {"gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "live.com", "icloud.com", "me.com", "mac.com", "ymail.com",
            "rocketmail.com", "hanmail.net", "daum.net", "naver.com", "nate.com", "hotmail.co.kr", "mail.com", "gmx.com",
            "protonmail.com", "proton.me"} | OLD_ISP
PARKING = re.compile(r"(sedoparking|parkingcrew|bodis|above\.com|afternic|dan\.com|hugedomains|parklogic)", re.I)
RISKY_RATE = 0.20   # domains whose earlier bounce rate was at least this are risky
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")


def extract(raw):
    """Return (addresses, fixed) from the raw email field."""
    s = raw.strip().strip("<>").replace("mailto:", "")
    t = re.sub(r"\s*@\s*", "@", s)
    t = re.sub(r"(@[^\s,;]+?),(com|net|org|edu|us|co|biz|info)\b", r"\1.\2", t)
    t = re.sub(r"\.+$", "", t)
    found = [e.strip(".'").lower() for e in EMAIL_RE.findall(t)]
    found = list(dict.fromkeys(found))
    fixed = bool(found) and (len(found) > 1 or found[0] != s.lower())
    return found, fixed


def mx_check(d):
    """dig the domain once for MX (plus A when there is no MX). Returns (status, hosts)."""
    def dig(rtype):
        r = subprocess.run(["dig", "+noall", "+comments", "+answer", "+time=3", "+tries=2", rtype, d],
                           capture_output=True, text=True, timeout=20).stdout
        st = re.search(r"status: (\w+)", r)
        ans = [l.split()[-2:] for l in r.splitlines() if l and not l.startswith(";") and f"\t{rtype}\t" in l.replace(" ", "\t")]
        return (st.group(1) if st else "ERROR"), ans
    try:
        st, ans = dig("MX")
        if st == "NXDOMAIN": return "nxdomain", ""
        if st != "NOERROR": return "error", st
        hosts = [a[-1].rstrip(".").lower() for a in ans]
        if hosts == [""] or hosts == ["."] or (ans and ans[0][-1] == "."): return "null-mx", ""
        if hosts:
            if any(PARKING.search(h + ".") for h in hosts): return "parked", " ".join(hosts)
            return "mx", " ".join(hosts[:3])
        st, ans = dig("A")
        return ("a-only" if ans else "no-mail"), ""
    except Exception as e:
        return "error", type(e).__name__


# ---- what we already know -------------------------------------------------------------------
contacted, bounced, suppressed = set(), set(), set()
for f in glob.glob(f"{OUT}/promo-*/emails.json"):
    contacted |= {e["to"].strip().lower() for e in json.load(open(f))["emails"]}
for f in [f"{OUT}/korean-biz-atlanta-ny-nj-2026-11-09.csv"]:
    if os.path.exists(f):
        contacted |= {x["이메일"].strip().lower() for x in csv.DictReader(open(f, encoding="utf-8-sig")) if x.get("이메일")}
if os.path.exists(f"{OUT}/promo-suppress.txt"):
    suppressed = {l.strip().lower() for l in open(f"{OUT}/promo-suppress.txt") if l.strip() and not l.startswith("#")}
sent_dom, bounce_dom = collections.Counter(), collections.Counter()
if os.path.exists(f"{OUT}/zoho-export.json"):
    z = json.load(open(f"{OUT}/zoho-export.json"))
    for m in z["messages"]:
        if m["from"] == z["account"]:
            contacted |= {a.lower() for a in m["to"] + m["cc"]}
        elif "failed" in m and m.get("kind", "bounce") == "bounce":
            bounced |= {a.lower() for a in m["failed"]}
    for a in contacted: sent_dom[a.split("@")[-1]] += 1
    for a in bounced: bounce_dom[a.split("@")[-1]] += 1


def history(d):
    n = sent_dom[d]
    return (bounce_dom[d] / n, n) if n >= 10 else (None, n)


# ---- addresses ------------------------------------------------------------------------------
recs = [json.loads(l) for l in open(PAGES) if l.strip()]
rows = []
for r in recs:
    if r.get("status") != 200 or not r.get("email"): continue
    found, fixed = extract(r["email"])
    base = {"id": r["id"], "br": r["br"], "kname": r.get("kname", ""), "cat": r.get("cat", ""), "homepage": r.get("homepage", ""),
            "raw": r["email"].strip()}
    if not found:
        rows.append({**base, "email": "", "fixed": "", "domain": ""}); continue
    for e in found:
        rows.append({**base, "email": e, "fixed": "Y" if fixed else "", "domain": e.split("@")[-1]})

doms = sorted({x["domain"] for x in rows if x["domain"] and x["domain"] not in FREEMAIL | TYPO | DEAD})
with ThreadPoolExecutor(16) as ex:
    dns = dict(zip(doms, ex.map(mx_check, doms)))

seen = set()
for x in rows:
    e, d = x["email"], x["domain"]
    rate, n = history(d) if d else (None, 0)
    x["history"] = f"{rate:.0%} of {n}" if rate is not None else ""
    x["mx"], x["mx_hosts"] = ("freemail", "") if d in FREEMAIL else dns.get(d, ("", ""))
    reason, verdict = "", "ok"
    if not e:
        verdict, reason = "invalid", "이메일 칸에 주소가 아님 (홈페이지 주소 등)"
    elif d in TYPO:
        verdict, reason = "invalid", "도메인 오타"
    elif e in suppressed:
        verdict, reason = "skip", "수신거부"
    elif e in bounced:
        verdict, reason = "skip", "이전에 반송된 주소"
    elif e in contacted:
        verdict, reason = "skip", "이미 보낸 주소"
    elif e in seen:
        verdict, reason = "skip", "이 파일 안에서 중복"
    elif x["mx"] == "nxdomain":
        verdict, reason = "invalid", "도메인이 없음 (만료)"
    elif x["mx"] in ("null-mx", "no-mail"):
        verdict, reason = "invalid", "메일을 받지 않는 도메인"
    elif x["mx"] == "parked":
        verdict, reason = "invalid", "주차된(판매 중) 도메인"
    elif x["mx"] in ("a-only", "error"):
        verdict, reason = "risky", "MX 레코드 없음" if x["mx"] == "a-only" else "DNS 조회 실패"
    elif d in DEAD:
        verdict, reason = "risky", "서비스가 끝난 옛 한국 메일"
    elif d in OLD_ISP:
        verdict, reason = "risky", "오래된 통신사 메일 (aol·verizon 등)"
    elif rate is not None and rate >= RISKY_RATE:
        verdict, reason = "risky", f"이 도메인 과거 반송률 {rate:.0%}"
    elif d not in FREEMAIL and d in bounce_dom:
        verdict, reason = "risky", "같은 도메인 다른 주소가 반송된 적 있음"
    if verdict in ("ok", "risky") and x["fixed"]:
        reason = (reason + "; " if reason else "") + f"형식 교정됨 ({x['raw']})"
        if verdict == "ok": verdict = "risky"
    if e: seen.add(e)
    x["verdict"], x["reason"] = verdict, reason

out = f"{OUT}/koreadaily/verified-{datetime.date.today().isoformat()}.csv"
cols = ["verdict", "reason", "email", "domain", "mx", "mx_hosts", "history", "fixed", "raw", "br", "id", "kname", "cat", "homepage"]
with open(out, "w", encoding="utf-8-sig", newline="") as f:
    w = csv.DictWriter(f, cols, extrasaction="ignore"); w.writeheader()
    order = {"ok": 0, "risky": 1, "skip": 2, "invalid": 3}
    w.writerows(sorted(rows, key=lambda x: (order[x["verdict"]], x["reason"], x["domain"])))

print(f"pages {len(recs)} · rows with an email field {sum(1 for r in recs if r.get('status') == 200 and r.get('email'))} · addresses {len(rows)}")
print(collections.Counter(x["verdict"] for x in rows).most_common())
for v in ("risky", "skip", "invalid"):
    for reason, c in collections.Counter(re.sub(r" \(.*", "", x["reason"]) for x in rows if x["verdict"] == v).most_common():
        print(f"  {v:7} {c:4}  {reason}")
ok = [x for x in rows if x["verdict"] == "ok"]
print("ok by kind:", collections.Counter("gmail" if x["domain"] == "gmail.com" else "freemail" if x["domain"] in FREEMAIL else "own domain" for x in ok).most_common())
print("→", out)

# the addresses worth a mailbox-level check (ok + risky), one per line, for upload to a verification service
upload = out.replace("verified-", "mailbox-check-").replace(".csv", ".txt")
with open(upload, "w") as f:
    f.write("\n".join(sorted({x["email"] for x in rows if x["verdict"] in ("ok", "risky")})) + "\n")
print("→", upload, f"({sum(1 for _ in open(upload))} addresses for the mailbox check)")
