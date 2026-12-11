# Pick who gets the one follow-up mail and write targets.json for build.mjs (subjectStyle "followup").
#   python3 scripts/promo-email/followup.py --start 2026-12-15 [--min-age-days 7] [--out scripts/output/promo-followup-2026-12]
# Source of truth for "was it sent" is the Zoho export (zoho-export.mjs), not the local schedule logs.
# Included: addresses that got a Nov/Dec promo mail (campaign targets) according to Zoho Sent.
# Excluded: bounced, answered (any non-automatic reply), suppressed, already got 2+ promo mails,
# first mail newer than --min-age-days before --start, and Sept-only recipients (different offer).
import argparse, datetime, glob, json, os, re
from collections import Counter, defaultdict
from zoneinfo import ZoneInfo

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
OUT = f"{ROOT}/scripts/output"
ap = argparse.ArgumentParser()
ap.add_argument("--start", required=True, help="first follow-up day, YYYY-MM-DD")
ap.add_argument("--min-age-days", type=int, default=7)
ap.add_argument("--zoho", default=f"{OUT}/zoho-export.json")
ap.add_argument("--out", default=f"{OUT}/promo-followup-2026-12")
A = ap.parse_args()
start = datetime.date.fromisoformat(A.start)
low = lambda s: (s or "").strip().lower()

# campaign targets (the mails the follow-up refers to); later campaigns win
CAMPAIGNS = ["promo-2026-11", "promo-2026-11-us-v4", "promo-2026-11-us-fill", "promo-2026-11-19", "promo-2026-11-30"]
tg = {}
for c in CAMPAIGNS:
    for t in json.load(open(f"{OUT}/{c}/targets.json"))["targets"]:
        tg[low(t["email"])] = dict(t, campaignFolder=c)
    if c == "promo-2026-11-19":  # drafts re-sent in campaign 3 carry their v4/fill target data, already loaded
        pass
subjects = {}
for c in CAMPAIGNS + ["promo-2026-11-19"]:
    for e in json.load(open(f"{OUT}/{c}/emails.json"))["emails"]: subjects.setdefault(low(e["to"]), set()).add(e["subject"])
for e in json.load(open(f"{OUT}/promo-2026-11-19/drafts-emails.json"))["emails"]: subjects.setdefault(low(e["to"]), set()).add(e["subject"])

suppress = set()
if os.path.exists(f"{OUT}/promo-suppress.txt"):
    suppress = {low(l) for l in open(f"{OUT}/promo-suppress.txt") if l.strip() and not l.startswith("#")}

Z = json.load(open(A.zoho)); me = Z["account"]
mine = [m for m in Z["messages"] if m["from"] == me]
sent_folder = Counter(m["folderId"] for m in mine).most_common(1)[0][0]
sent = defaultdict(list)
for m in mine:
    if m["folderId"] != sent_folder: continue
    for a in m["to"] + m["cc"]: sent[a].append(m)
bounced, replied = set(), set()
AUTO = re.compile(r"(auto(matic)?[- ]?reply|automatische|out of (the )?office|자동\s*(응답|회신)|부재)", re.I)
for m in Z["messages"]:
    if m["from"] == me: continue
    if "failed" in m:
        if m.get("kind", "bounce") == "bounce": bounced |= set(m["failed"])
    elif m["from"] in tg and not AUTO.search(m["subject"] + " " + m["summary"]):
        replied.add(m["from"])

# Optional re-check of broken/mobile sites (steps 2-4 run in <out>/recheck): "still" adds
# "오늘 다시 들어가 보았는데…"; a site that now works is dropped; anything unclear stays neutral.
recheck = {}
rc = f"{A.out}/recheck/classified.json"
if os.path.exists(rc):
    for c in json.load(open(rc)): recheck[low(c["email"])] = c["variant"]

TZ = lambda r: ZoneInfo("America/Los_Angeles" if r in ("남가주", "북가주", "캘리포니아") else "America/New_York")
targets, why, whyids = [], Counter(), defaultdict(list)
for a, t in tg.items():
    msgs = sorted(sent.get(a, []), key=lambda m: m["sentAt"] or "")
    promo = [m for m in msgs if m["subject"] in subjects.get(a, set()) or (m["sentAt"] or "") >= "2026-11-01"]
    reason = ("Zoho 보낸편지함에 11~12월 메일 없음" if not promo else "반송됨" if a in bounced else "회신 있음 (직접 확인)" if a in replied
              else "수신거부 목록" if a in suppress else "이미 2통 이상 받음" if len(promo) >= 2 else None)
    if reason: why[reason] += 1; whyids[reason].append(a); continue
    last = datetime.datetime.fromisoformat(promo[-1]["sentAt"].replace("Z", "+00:00")).astimezone(TZ(t.get("region")))
    if (start - last.date()).days < A.min_age_days:
        k = f"첫 메일 {A.min_age_days}일 미만"; why[k] += 1; whyids[k].append(a); continue
    now = recheck.get(a)
    if t["variant"] in ("broken", "mobile") and now == "has-site":
        k = "사이트가 그사이 정상화됨"; why[k] += 1; whyids[k].append(a); continue
    out = {k: t[k] for k in ["id", "email", "name", "title", "greet", "region", "industry", "variant", "site", "phone", "city"] if t.get(k)}
    if now and now == t["variant"]: out["recheck"] = "still"
    out["firstSent"] = f"{last.month}월 {last.day}일"
    out["firstSubject"] = promo[-1]["subject"]
    out["evidence"] = f"{last.date().isoformat()} 발송: {promo[-1]['subject']}"
    targets.append(out)

targets.sort(key=lambda t: (t["region"] in ("남가주", "북가주", "캘리포니아"), t["evidence"][:10], t["id"]))  # East Coast first so it is not squeezed into the last day
os.makedirs(A.out, exist_ok=True)
json.dump({"campaign": "followup_2026_12", "subjectStyle": "followup", "checkedAt": datetime.date.today().isoformat(),
           "zohoExportedAt": Z["exportedAt"], "targets": targets,
           "excluded": [{"reason": k, "ids": v} for k, v in whyids.items()], "callList": []},
          open(f"{A.out}/targets.json", "w"), ensure_ascii=False, indent=1)
print("follow-up targets", len(targets), "of", len(tg), "campaign addresses")
print("excluded", why.most_common())
print("by first-mail date", sorted(Counter(t["evidence"][:10] for t in targets).items()))
print("by region", Counter(t["region"] for t in targets).most_common())
