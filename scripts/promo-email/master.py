# Master sheet of every business the promo campaigns touched: one row per address.
#   python3 scripts/promo-email/master.py [--zoho scripts/output/zoho-export.json] [--out file.xlsx]
# Local records (scripts/output/promo-*/) say what was planned; the Zoho export
# (zoho-export.mjs) says what was actually sent, bounced or answered. Without the
# export the sheet still builds, with the Zoho columns empty.
import argparse, csv, datetime, glob, json, os, re
from collections import Counter, defaultdict
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
OUTDIR = f"{ROOT}/scripts/output"
ap = argparse.ArgumentParser()
ap.add_argument("--zoho", default=f"{OUTDIR}/zoho-export.json")
ap.add_argument("--out", default=f"{OUTDIR}/promo-master-{datetime.date.today().isoformat()}.xlsx")
# The feeder's plan (follow-up mail and later): which mail it sent, still holds, or missed.
ap.add_argument("--plan", default=os.path.expanduser("~/.makepageit-promo/plan.json"))
A = ap.parse_args()

def load(p, default=None):
    return json.load(open(p)) if os.path.exists(p) else default
def emails(folder): return load(f"{OUTDIR}/{folder}/emails.json", {"emails": []})["emails"]
def targets(folder): return load(f"{OUTDIR}/{folder}/targets.json", {"targets": []})
def slog(folder): return load(f"{OUTDIR}/{folder}/schedule-log.json", [])
low = lambda s: (s or "").strip().lower()

VARIANT = {"broken": "고장", "mobile": "모바일 미대응", "sns": "SNS만 있음", "no-site": "홈페이지 없음", "has-site": "홈페이지 있음"}
INDUSTRY = {"church": "교회", "catholic": "성당", "oriental": "한의원", "chiro": "척추신경", "dental": "치과", "tax": "회계·세무",
            "law": "법률", "notary": "법무·공증·번역", "insurance": "보험", "mortgage": "융자", "realestate": "부동산", "hvac": "냉난방",
            "plumbing": "플러밍", "electric": "전기", "landscaping": "조경", "pest": "방역", "contractor": "건축·인테리어", "beauty": "미용실",
            "skincare": "피부관리", "taekwondo": "태권도", "autorepair": "자동차 정비", "florist": "꽃집", "tutoring": "학원", "music": "음악학원",
            "academy": "미술학원", "golf": "골프", "preschool": "유치원", "optical": "안경", "travel": "여행사", "limo": "택시·리무진",
            "moving": "이사·운송", "restaurant": "식당", "healthfood": "건강식품", "retail": "소매", "spa": "사우나", "medical": "병원",
            "embroidery": "자수"}

rows = {}  # address → row dict
def row(addr):
    a = low(addr)
    if a not in rows: rows[a] = {"email": a, "history": []}
    return rows[a]
def put_target(t, campaign):
    r = row(t["email"])
    for k_src, k in [("name", "name"), ("greet", "greet"), ("industry", "industry"), ("variant", "variant"), ("region", "region"),
                     ("city", "city"), ("phone", "phone"), ("site", "site"), ("evidence", "evidence"), ("id", "id")]:
        if t.get(k_src): r[k] = t[k_src]
    r.setdefault("greet", f"{t.get('name','')} {t.get('title','')}".strip())

# ---- campaign 1: Atlanta / NY / NJ, scheduled 11/10 (<45, straight into the Outbox) ----
for t in targets("promo-2026-11")["targets"]: put_target(t, "1차")
for e in emails("promo-2026-11"): row(e["to"])["subject"] = e["subject"]
for l in slog("promo-2026-11"):
    r = row(l["to"]); r.update(campaign="1차 애틀랜타·뉴욕·뉴저지", planned=l["scheduleTime"], tz=l["tz"],
                               local="예약됨 → 정시 발송 (11/10)")

# ---- campaign 2: cancelled drafts (us, v2, v3) then v4 + fill (11/11–11/13) ----
for f in ["promo-2026-11-us", "promo-2026-11-us-v2", "promo-2026-11-us-v3"]:
    for t in targets(f)["targets"]:
        r = row(t["email"]); r["history"].append(f.replace("promo-2026-11-", "2차 ") + " 취소")
        if "campaign" not in r:
            put_target(t, "2차"); r.update(campaign="2차 취소분", local="예약했다가 발송 전 취소 (정상 사이트라 이후 대상에서 뺌)")
v4fill = []
for f in ["promo-2026-11-us-v4", "promo-2026-11-us-fill"]:
    for t in targets(f)["targets"]: put_target(t, "2차")
    for e in emails(f): row(e["to"])["subject"] = e["subject"]
    v4fill += [dict(l, folder=f) for l in slog(f)]
v4fill.sort(key=lambda l: l["at"])
drafts = {low(e["to"]): e for e in load(f"{OUTDIR}/promo-2026-11-19/drafts-emails.json", {"emails": []})["emails"]}
redo = {low(x) for x in open(f"{OUTDIR}/promo-2026-11-19/drafts-include.txt").read().split() if x.strip()}
dropped = {low(x) for x in load(f"{OUTDIR}/promo-2026-11-19/drafts-dropped.json", {"dropped": []})["dropped"]}
for i, l in enumerate(v4fill):
    r = row(l["to"]); a = low(l["to"])
    r.update(campaign="2차 남가주·DC (v4·fill)", planned=l["scheduleTime"], tz=l["tz"])
    if a == "sishin001@yahoo.com":
        r["local"] = "임시보관함으로 빠짐 → 사장님이 Zoho에서 11/11 10:00로 직접 다시 예약"; r["planned"] = "2026-11-11 10:00:00"
    elif a in drafts:
        if a in redo: r["local"] = "임시보관함에 갇힘 (Zoho 예약 한도) → 3차에서 다시 발송"; r["campaign"] = "3차 (임시보관함 재발송)"; r["planned"] = ""
        elif a in dropped: r["local"] = "임시보관함에 갇힘 → 사이트 상태가 바뀌어 다시 보내지 않음 (보내지 않음)"
        else: r["local"] = "임시보관함에 갇힘 → 3차 재발송 목록에 없음 (보내지 않음)"
    elif i < 51: r["local"] = "보낼편지함에 예약됨 → 정시 발송"
    else: r["local"] = "임시보관함으로 빠짐 → 11/12~11/18 따로 발송된 것으로 기록됨 (README)"

# ---- campaign 3: new 276 via feeder 11/19–11/25 ----
for t in targets("promo-2026-11-19")["targets"]:
    put_target(t, "3차"); row(t["email"]).update(campaign="3차 신규 (피더)", local="피더로 예약 (11/19~11/25, 실제 시각은 다른 Mac의 plan.json)")
for e in emails("promo-2026-11-19"): row(e["to"])["subject"] = e["subject"]

# ---- campaign 4: 638 via feeder 11/30– ----
for t in targets("promo-2026-11-30")["targets"]:
    put_target(t, "4차"); row(t["email"]).update(campaign="4차 (피더)", local="피더로 예약 (11/30~12/9, 실제 시각은 다른 Mac의 plan.json)")
for e in emails("promo-2026-11-30"): row(e["to"])["subject"] = e["subject"]

# ---- candidates not yet sent ----
for f in sorted(glob.glob(f"{OUTDIR}/promo-2026-12-*")):
    name = os.path.basename(f)
    sent_already = {a for a, r in rows.items() if r.get("campaign")}
    for t in targets(name)["targets"]:
        if low(t["email"]) in sent_already: continue
        put_target(t, name); row(t["email"]).update(campaign=f"5차 후보 ({name[6:]})", local="후보 (아직 보내지 않음)")
    for e in emails(name):
        if not rows[low(e["to"])].get("subject"): rows[low(e["to"])]["subject"] = e["subject"]

suppress = set()
if os.path.exists(f"{OUTDIR}/promo-suppress.txt"):
    suppress = {low(l) for l in open(f"{OUTDIR}/promo-suppress.txt") if l.strip()}

followup = set()
for f in glob.glob(f"{OUTDIR}/promo-followup-*/targets.json"):
    followup |= {low(t["email"]) for t in load(f)["targets"]}

# Feeder plan: per address, what happened to the mail it holds (follow-ups from 12/11 on).
PLAN = load(A.plan)
FEED = {"sent": "발송됨", "scheduled": "예약됨 (Zoho 보낼편지함)", "pending": "발송 대기", "missed": "놓침 (컴퓨터 꺼짐, 미발송)",
        "skipped": "건너뜀", "failed": "예약 실패", "drafted": "임시보관함으로 빠짐", "vanished": "보낼편지함에서 사라짐"}
feed = {}
if PLAN:
    for e in PLAN["entries"]:
        when = (e.get("sentAt") or "")[:10] if e["status"] == "sent" else (e.get("scheduledFor") or e.get("slot") or "")
        feed[low(e["to"])] = f"{FEED.get(e['status'], e['status'])} {when}".strip() + (f" · {e['note']}" if e["status"] == "skipped" and e.get("note") else "")

# ---- Zoho ----
Z = load(A.zoho)
zinfo = defaultdict(lambda: {"sent": [], "bounce": [], "reply": [], "draft": [], "outbox": []})
folder_label, others = {}, []
if Z:
    me = Z["account"]
    mine = [m for m in Z["messages"] if m["from"] == me]
    per_folder = Counter(m["folderId"] for m in mine)
    sent_folder = per_folder.most_common(1)[0][0] if per_folder else None
    for fid in Z["folders"]:
        folder_label[fid] = ("보낸편지함" if fid == sent_folder else "임시보관함" if fid == "7644173000000008009"
                             else "보낼편지함/기타(우리가 보낸 메일)" if per_folder.get(fid) else "받은편지함/기타")
    exported = Z["exportedAt"]
    for m in mine:
        lab = folder_label.get(m["folderId"], "")
        for a in m["to"] + m["cc"]:
            if lab == "보낸편지함": zinfo[a]["sent"].append(m)
            elif lab == "임시보관함": zinfo[a]["draft"].append(m)
            else: zinfo[a]["outbox"].append(m)
    for m in Z["messages"]:
        if m["from"] == me: continue
        if "failed" in m:
            if m.get("kind", "bounce") == "bounce":
                for a in m["failed"]: zinfo[a]["bounce"].append(m)
        elif m["from"] in rows or m["from"] in zinfo:
            zinfo[m["from"]]["reply"].append(m)
    # Sept 2026 batch: only Zoho knows it. Name = subject up to the first comma ("OO 사장님, 웹사이트 제작을 …").
    TEST = {"kish1919@gmail.com"}
    for a in sorted(zinfo):
        msgs = sorted(zinfo[a]["sent"], key=lambda m: m["sentAt"] or "")
        if a in rows or a in TEST or not msgs or (msgs[0]["sentAt"] or "") >= "2026-11-01": continue
        first = msgs[0]; greet = first["subject"].split(",")[0].strip()
        r = row(a); r.update(campaign="0차 9월 발송 (Zoho 기록만)", greet=greet,
                             name=re.sub(r"\s*(사장님|대표님|원장님|목사님|변호사님|회계사님|님)$", "", greet),
                             subject=first["subject"], planned=(first["sentAt"] or "")[:16].replace("T", " "), tz="UTC",
                             local="로컬 파일 없음 — Zoho 보낸편지함 기록")
    others = sorted({a for a in zinfo if a not in rows and zinfo[a]["sent"]})

UNSUB = re.compile(r"(수신\s*거부|수신을\s*원하지|보내지\s*마|빼\s*주|그만|unsubscribe|remove me|take me off|stop sending|do not (email|contact)|not interested)", re.I)
AUTO = re.compile(r"(auto(matic)?[- ]?reply|out of (the )?office|자동\s*응답|부재)", re.I)

def decide(r):
    z = zinfo[r["email"]] if Z else None
    local = r.get("local", "")
    planned_send = not any(s in local for s in ["취소", "보내지 않음", "후보"]) or "Zoho" in local
    if not Z:
        if r["email"] in suppress: return "수신거부"
        return "발송 예정이었음 (Zoho 확인 전)" if planned_send else ("후보 (미발송)" if "후보" in local else "보내지 않음")
    if z["bounce"]: return "반송 (도달 못 함)"
    if [m for m in z["reply"] if not AUTO.search(m["subject"] + m["summary"])]: return "발송됨 · 회신 있음"
    if r["email"] in suppress: return "수신거부"
    if z["sent"]: return "발송됨"
    if z["outbox"]: return "보낼편지함 대기 중"
    if z["draft"]: return "임시보관함에만 있음 (보내지 않음)"
    return "Zoho 발송 기록 없음 (확인 필요)" if planned_send else ("후보 (미발송)" if "후보" in local else "보내지 않음")

COLS = [("최종 상태", 26), ("이메일", 30), ("업체명", 22), ("받는 분", 26), ("업종", 12), ("유형", 13), ("지역", 10), ("도시", 14),
        ("전화", 15), ("캠페인", 22), ("로컬 기록", 48), ("예정 시각(현지)", 18), ("시간대", 18), ("메일 제목", 50),
        ("Zoho 발송 횟수", 10), ("Zoho 처음 발송(UTC)", 20), ("Zoho 마지막 발송(UTC)", 20), ("반송 사유", 48), ("회신 (요약)", 48),
        ("홈페이지", 28), ("근거", 48), ("이전 이력", 28), ("업체 ID", 9), ("후속 메일 대상", 12), ("후속 메일 (12월~)", 30)]
ORDER = {"0차": 0, "1차": 1, "2차 남": 2, "3차 (": 3, "3차 신": 4, "4차": 5, "5차": 6, "2차 취": 7}
def ckey(r): return (next((v for k, v in ORDER.items() if r.get("campaign", "").startswith(k)), 9), r.get("planned", ""), r["email"])

master = []
for r in sorted(rows.values(), key=ckey):
    z = zinfo[r["email"]] if Z else None
    sent = sorted(m["sentAt"] or "" for m in (z["sent"] if z else []))
    master.append([decide(r), r["email"], r.get("name", ""), r.get("greet", ""), INDUSTRY.get(r.get("industry"), r.get("industry", "")),
                   VARIANT.get(r.get("variant"), r.get("variant", "")), r.get("region", ""), r.get("city", ""), r.get("phone", ""),
                   r.get("campaign", ""), r.get("local", ""), r.get("planned", ""), r.get("tz", ""), r.get("subject", ""),
                   len(sent) if Z else "", sent[0][:16].replace("T", " ") if sent else "", sent[-1][:16].replace("T", " ") if sent else "",
                   " / ".join(f"{(m['receivedAt'] or '')[:10]} {m['reason']}" for m in z["bounce"])[:500] if z else "",
                   " / ".join(f"{(m['receivedAt'] or '')[:10]} {m['subject']}: {m['summary']}" for m in z["reply"])[:500] if z else "",
                   r.get("site", ""), r.get("evidence", ""), ", ".join(r["history"]), r.get("id", ""),
                   "예" if r["email"] in followup else "", feed.get(r["email"], "")])

# ---- every business ever collected, one row per business ----
# Sources: the 11/9 directory CSVs, the 8/30 Google Maps leads, the Korea Daily
# pages (12/11~), plus any mailed address none of them holds (e.g. the Sept batch).
# Same email = same business; without email, same phone (last 10 digits) = same business.
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")
KD = {"NY": "뉴욕/뉴저지", "DC": "워싱턴DC", "AT": "애틀랜타", "SF": "북가주", "CH": "시카고", "SE": "시애틀", "DA": "텍사스",
      "HI": "하와이", "DE": "덴버", "VE": "라스베이거스", "SD": "샌디에이고"}
biz, by_email, by_phone, by_name = [], {}, {}, {}
digits = lambda s: re.sub(r"\D", "", s or "")[-10:]
def add_biz(src, name="", ename="", cat="", region="", addr="", phone="", email_raw="", site="", extra=""):
    raw = (email_raw or "").strip()
    m = EMAIL_RE.search(raw.replace(" @ ", "@").replace(",com", ".com"))
    email = low(m.group(0)) if m else ""
    bad = raw if raw and (not m or m.group(0) != raw) else ""
    ph = digits(phone); nk = (re.sub(r"\W", "", (name or ename).lower()), re.sub(r"\W", "", addr.lower())[:20])
    i = by_email.get(email) if email else None
    if i is None and ph and len(ph) == 10:
        j = by_phone.get(ph)
        if j is not None and not (email and biz[j]["email"] and biz[j]["email"] != email): i = j
    if i is None and not email and not ph and nk[0]: i = by_name.get(nk)
    if i is None:
        i = len(biz); biz.append({"email": "", "bad": "", "src": [], "name": "", "ename": "", "cat": "", "region": "", "addr": "",
                                  "phone": "", "site": "", "extra": ""})
    b = biz[i]
    for k, v in [("email", email), ("bad", bad), ("name", name), ("ename", ename), ("cat", cat), ("region", region),
                 ("addr", addr), ("phone", phone), ("site", site), ("extra", extra)]:
        if v and not b[k]: b[k] = v.strip()
    if src not in b["src"]: b["src"].append(src)
    if email: by_email.setdefault(email, i)
    if ph and len(ph) == 10: by_phone.setdefault(ph, i)
    if nk[0] and not email and not ph: by_name.setdefault(nk, i)

def rd(p): return list(csv.DictReader(open(p, encoding="utf-8-sig"))) if os.path.exists(p) else []
for x in rd(f"{OUTDIR}/korean-biz-us-with-email-2026-11-09.csv"):
    add_biz(f"{x['업소록 출처']} (11/9 수집)", x["업체명"], x["영문명"], x["업종"], f"{x['주']} {x['도시']}".strip(), x["주소"],
            x["전화번호"], x["이메일"], x["홈페이지 주소"], x.get("비고", ""))
for x in rd(f"{OUTDIR}/korean-biz-atlanta-ny-nj-2026-11-09.csv"):
    add_biz(f"{x['업소록 출처']} (11/9 수집)", x["업체명"], x["영문명"], x["업종"], x["지역"], x["주소"], x["전화번호"], x["이메일"],
            x["홈페이지 주소"])
KD_PAGES = f"{OUTDIR}/koreadaily/pages.jsonl"
kd_regions = Counter()
if os.path.exists(KD_PAGES):
    for l in open(KD_PAGES):
        d = json.loads(l)
        if d.get("status") != 200: continue
        kd_regions[d["br"]] += 1
        add_biz(f"미주중앙일보 {KD.get(d['br'], d['br'])} 업소록 (12/11~ 수집)", d.get("kname", ""), d.get("ename", ""), d.get("cat", ""),
                KD.get(d["br"], d["br"]), d.get("addr", ""), d.get("phone", ""), d.get("email", ""), d.get("homepage", ""))
for x in rd(f"{OUTDIR}/leads-2026-08-30.csv"):
    add_biz("구글 지도 (8/30 수집, 이메일 없음)", x["name"], "", x["category"], "", x["address"], x["phone"], "", "",
            f"평점 {x['rating']} ({x['reviewCount']}건)" if x.get("rating") else "")
for r in rows.values():  # mailed / candidate addresses no directory file holds
    if r["email"] not in by_email:
        add_biz("캠페인 기록 (업소록 파일에 없음)", r.get("name", ""), "", INDUSTRY.get(r.get("industry"), r.get("industry", "")),
                r.get("region", ""), "", r.get("phone", ""), r["email"], r.get("site", ""))

# Korea Daily address check (verify-emails.py): newest file wins.
verdict = {}
for f in sorted(glob.glob(f"{OUTDIR}/koreadaily/verified-*.csv")):
    for x in rd(f):
        v = {"ok": "검사 통과", "risky": "위험 (반송 가능성 높음)", "invalid": "주소 오류", "skip": "제외"}.get(x["verdict"], x["verdict"])
        for a in {low(x["email"]), low(x.get("raw", "")), low(x.get("fixed", ""))} - {""}:
            verdict[a] = f"{v}{' — ' + x['reason'] if x.get('reason') else ''}"
mrow = {m[1]: m for m in master}
def biz_status(b):
    e = b["email"]
    if not e: return "주소 형식 오류" if b["bad"] else "이메일 없음"
    if e in mrow:
        s = mrow[e][0]
        return "후보 (아직 안 보냄)" if s.startswith("후보") else s
    if e in suppress: return "수신거부"
    if Z and zinfo[e]["bounce"]: return "반송 (도달 못 함)"
    if Z and zinfo[e]["sent"]: return "발송됨"
    if verdict.get(e, "").startswith("주소 오류"): return "주소 오류 (검사)"
    return "아직 안 보냄"
BCOLS = [("메일 상태", 24), ("업체명", 26), ("영문명", 24), ("업종", 16), ("지역", 14), ("주소", 36), ("전화", 15), ("이메일", 30),
         ("이메일 원문 (형식 오류)", 26), ("홈페이지", 28), ("주소 검사 (중앙일보분)", 30), ("캠페인", 22), ("Zoho 발송 횟수", 10),
         ("마지막 발송(UTC)", 18), ("반송 사유", 40), ("회신", 40), ("후속 메일 (12월~)", 28), ("출처", 40), ("비고", 24)]
allbiz = []
for b in biz:
    e = b["email"]; m = mrow.get(e)
    zs = sorted(x["sentAt"] or "" for x in zinfo[e]["sent"]) if Z and e else []
    allbiz.append([biz_status(b), b["name"], b["ename"], b["cat"], b["region"], b["addr"], b["phone"], e, b["bad"], b["site"],
                   verdict.get(e, ""), m[9] if m else "", len(zs) if zs else "", zs[-1][:16].replace("T", " ") if zs else "",
                   m[17] if m else "", m[18] if m else "", feed.get(e, ""), " · ".join(b["src"]), b["extra"]])
BORDER = ["발송됨 · 회신 있음", "발송됨", "보낼편지함 대기 중", "반송 (도달 못 함)", "수신거부", "후보 (아직 안 보냄)", "아직 안 보냄",
          "주소 오류 (검사)", "주소 형식 오류", "이메일 없음"]
allbiz.sort(key=lambda r: (BORDER.index(r[0]) if r[0] in BORDER else len(BORDER), r[4], r[1]))

# ---- workbook ----
F = "Arial"
HEAD = PatternFill("solid", start_color="1F2937"); HFONT = Font(name=F, bold=True, color="FFFFFF")
BAD = PatternFill("solid", start_color="FDE2E1"); WARN = PatternFill("solid", start_color="FEF3C7"); GOOD = PatternFill("solid", start_color="E3F4E8")
def sheet(ws, cols, data, color_col=None):
    ws.append([c for c, _ in cols])
    for i, (_, w) in enumerate(cols, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
        c = ws.cell(1, i); c.fill = HEAD; c.font = HFONT; c.alignment = Alignment(vertical="center", wrap_text=True)
    for d in data: ws.append(d)
    for rr in ws.iter_rows(min_row=2):
        for c in rr: c.font = Font(name=F, size=10); c.alignment = Alignment(vertical="top")
        if color_col is not None:
            s = str(rr[color_col].value or "")
            fill = BAD if re.search(r"반송|수신거부|보내지 않음|기록 없음|오류", s) else WARN if re.search(r"예정|대기|후보|임시", s) else GOOD if "발송됨" in s else None
            if fill: rr[color_col].fill = fill
    ws.freeze_panes = "C2" if color_col is not None else "A2"
    ws.auto_filter.ref = ws.dimensions

wb = Workbook()
ws = wb.active; ws.title = "요약"
wm = wb.create_sheet("마스터"); sheet(wm, COLS, master, color_col=0)
n = len(master) + 1
statuses = sorted({m[0] for m in master}); camps = [c for c in dict.fromkeys(m[9] for m in master)]
ws["A1"] = "MakePageIT 프로모션 이메일 마스터"; ws["A1"].font = Font(name=F, bold=True, size=14)
ws["A2"] = (f"만든 날: {datetime.date.today().isoformat()} · Zoho 기록: "
            + (f"{Z['exportedAt'][:16].replace('T',' ')} UTC 기준으로 반영" if Z else "아직 반영 안 됨 — zoho-export.mjs 실행 후 master.py를 다시 돌리면 실제 발송·반송·회신이 채워집니다"))
ws["A2"].font = Font(name=F, size=10, italic=True, color="B91C1C" if not Z else "374151")
ws["A4"] = "캠페인 \\ 최종 상태"; ws["A4"].font = Font(name=F, bold=True)
for j, s in enumerate(statuses, 2):
    c = ws.cell(4, j, s); c.font = Font(name=F, bold=True); c.alignment = Alignment(wrap_text=True); ws.column_dimensions[get_column_letter(j)].width = 16
tc = len(statuses) + 2
ws.cell(4, tc, "합계").font = Font(name=F, bold=True)
for i, camp in enumerate(camps, 5):
    ws.cell(i, 1, camp).font = Font(name=F)
    for j in range(2, tc):
        ws.cell(i, j, f'=COUNTIFS(마스터!$J$2:$J${n},$A{i},마스터!$A$2:$A${n},{get_column_letter(j)}$4)').font = Font(name=F)
    ws.cell(i, tc, f"=SUM(B{i}:{get_column_letter(tc-1)}{i})").font = Font(name=F, bold=True)
last = 4 + len(camps); tr = last + 1
ws.cell(tr, 1, "합계").font = Font(name=F, bold=True)
for j in range(2, tc + 1):
    L = get_column_letter(j); ws.cell(tr, j, f"=SUM({L}5:{L}{last})").font = Font(name=F, bold=True)
ws.column_dimensions["A"].width = 30
notes = [
    "읽는 법",
    "· 한 줄 = 한 이메일 주소. 같은 주소가 여러 캠페인에 있었으면 마지막으로 실제 보낸 캠페인 기준이고, 이전 이력은 '이전 이력' 칸에 있습니다.",
    "· 로컬 기록 = 이 저장소의 scripts/output/promo-*/ 파일(예약 기록, 임시보관함 목록)에서 읽은 내용입니다.",
    "· 2차 v4·fill 600통 중 '처음 51통'은 예약 API 호출 시각(schedule-log의 at) 순서로 정했습니다 (README 2026-11-19 확인 기준).",
    "· 3차·4차의 실제 예약 시각은 피더를 돌린 Mac의 ~/.makepageit-promo/plan.json에만 있어 비워 두었습니다.",
    "· 최종 상태가 '반송'·'수신거부'인 주소는 scripts/output/promo-suppress.txt에 넣어야 다음 선정에서 빠집니다.",
]
for k, t in enumerate(notes, tr + 2):
    ws.cell(k, 1, t).font = Font(name=F, bold=(k == tr + 2), size=10)

# every collected business: sheet + summary block
wa = wb.create_sheet("전체 업체", 1)
sheet(wa, BCOLS, allbiz, color_col=0)
na = len(allbiz) + 1
k = tr + 2 + len(notes) + 1
ws.cell(k, 1, "수집한 한인 업체 전체 ('전체 업체' 시트, 한 줄 = 한 업체)").font = Font(name=F, bold=True, size=12)
k += 1
ws.cell(k, 1, "메일 상태").font = Font(name=F, bold=True); ws.cell(k, 2, "업체 수").font = Font(name=F, bold=True)
bstat = [s for s in BORDER if any(r[0] == s for r in allbiz)] + sorted({r[0] for r in allbiz} - set(BORDER))
for s in bstat:
    k += 1; ws.cell(k, 1, s).font = Font(name=F)
    ws.cell(k, 2, f'=COUNTIF(\'전체 업체\'!$A$2:$A${na},A{k})').font = Font(name=F)
k += 1; ws.cell(k, 1, "합계").font = Font(name=F, bold=True)
ws.cell(k, 2, f"=SUM(B{k - len(bstat)}:B{k - 1})").font = Font(name=F, bold=True)
k += 2
ws.cell(k, 1, "출처 (한 업체가 여러 출처에 있으면 각각 셉니다)").font = Font(name=F, bold=True)
ws.cell(k, 2, "업체 수").font = Font(name=F, bold=True); ws.cell(k, 3, "이메일 있음").font = Font(name=F, bold=True)
for src in sorted({s for b in biz for s in b["src"]}):
    k += 1; ws.cell(k, 1, src).font = Font(name=F)
    ws.cell(k, 2, f'=COUNTIF(\'전체 업체\'!$R$2:$R${na},"*"&A{k}&"*")').font = Font(name=F)
    ws.cell(k, 3, f'=COUNTIFS(\'전체 업체\'!$R$2:$R${na},"*"&A{k}&"*",\'전체 업체\'!$H$2:$H${na},"?*")').font = Font(name=F)
k += 2
kd_note = ", ".join(f"{KD.get(r, r)} {n:,}곳" for r, n in kd_regions.most_common())
for t in ["· 같은 이메일, 또는 이메일이 없으면 같은 전화번호(끝 10자리)는 한 업체로 합쳤습니다. 출처 칸에 모든 출처가 나옵니다.",
          "· 메일 상태는 Zoho 기록(발송·반송·회신), 수신거부 목록, 피더 계획(후속 메일), 주소 검사 결과를 합친 것입니다.",
          "· '주소 형식 오류' = 업소록의 이메일 칸에 홈페이지 주소나 깨진 주소가 들어 있던 곳입니다 (원문은 '이메일 원문' 칸).",
          "· '주소 오류 (검사)' = verify-emails.py가 없는 도메인·메일 안 받는 도메인으로 판정한 주소입니다. 메일함이 실제 있는지는 알 수 없습니다.",
          f"· 미주중앙일보 업소록(LA 외 11개 지역판)은 12/13에 수집이 멈춘 상태입니다. 받은 곳: {kd_note}. 아직 안 받은 지역판: {', '.join(v for c, v in KD.items() if c not in kd_regions)}." if kd_regions else ""]:
    if t: ws.cell(k, 1, t).font = Font(name=F, size=10); k += 1

# not reached / not sent
bad = [m for m in master if re.search(r"반송|수신거부|보내지 않음|기록 없음|임시보관함에만", m[0]) and not m[9].startswith("2차 취소")]
wb2 = wb.create_sheet("도달 못 함"); sheet(wb2, COLS, bad, color_col=0)
cand = [m for m in master if m[9].startswith("5차")]
wc = wb.create_sheet("5차 후보"); sheet(wc, COLS, cand, color_col=0)

# phone list (from every campaign's callList)
calls, seen = [], set()
for f in sorted(glob.glob(f"{OUTDIR}/promo-*/targets.json")):
    for c in load(f).get("callList", []):
        key = (c.get("name"), c.get("phone"))
        if key in seen: continue
        seen.add(key); calls.append([c.get("name", ""), c.get("phone", ""), c.get("hook", c.get("reason", "")), os.path.basename(os.path.dirname(f))])
wp = wb.create_sheet("전화 대상"); sheet(wp, [("업체명", 24), ("전화", 16), ("이유", 80), ("캠페인 폴더", 22)], calls)

if Z:
    KIND = {"bounce": "반송", "delay": "지연 경고 (반송 아님)", "forward": "전달 실패 (우리 설정, 반송 아님)"}
    bl = [[(m["receivedAt"] or "")[:16].replace("T", " "), KIND.get(m.get("kind", "bounce")), ", ".join(m["failed"]),
           rows[m["failed"][0]].get("campaign", "") if m["failed"] and m["failed"][0] in rows else "9월 발송 등 (로컬 기록 없음)",
           m["subject"], m["reason"], m["from"]]
          for m in sorted(Z["messages"], key=lambda m: m["receivedAt"] or "") if "failed" in m]
    sheet(wb.create_sheet("반송 알림"), [("받은 시각(UTC)", 18), ("종류", 16), ("실패 주소", 34), ("캠페인", 22), ("제목", 40), ("사유", 80), ("보낸 곳", 28)], bl)
    rl = [[(m["receivedAt"] or "")[:16].replace("T", " "), m["from"], rows[m["from"]].get("name", "") if m["from"] in rows else "",
           m["subject"], m["summary"]] for m in Z["messages"] if m["from"] != Z["account"] and "failed" not in m and m["from"] in rows]
    sheet(wb.create_sheet("업체 회신"), [("받은 시각(UTC)", 18), ("보낸 사람", 30), ("업체명", 22), ("제목", 40), ("내용 요약", 90)], rl)
    ol = [[a, len(zinfo[a]["sent"]), zinfo[a]["sent"][0]["subject"], (zinfo[a]["sent"][0]["sentAt"] or "")[:16]] for a in others]
    sheet(wb.create_sheet("Zoho에만 있는 수신자"), [("이메일", 34), ("보낸 횟수", 10), ("제목 (첫 메일)", 70), ("처음 발송(UTC)", 18)], ol)

wb.save(A.out)
print("saved", A.out)
print("rows", len(master), "| by status", Counter(m[0] for m in master).most_common())
print("by campaign", Counter(m[9] for m in master).most_common())
print("all businesses", len(allbiz), "| by status", Counter(r[0] for r in allbiz).most_common())
print("not reached/not sent sheet", len(bad), "| candidates", len(cand), "| call list", len(calls))
