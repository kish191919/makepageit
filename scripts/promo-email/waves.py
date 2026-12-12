#!/usr/bin/env python3
"""Send a batch in two waves: gmail first, the rest only after the gmail wave's bounces look normal.

    python3 scripts/promo-email/waves.py split <emails.json>
        → wave1-gmail.txt and wave2-rest.txt next to emails.json, for zoho-feeder.mjs --only=
    python3 scripts/promo-email/waves.py bounces <wave1-gmail.txt> [--since 2026-12-14]
        bounce rate of that list, from scripts/output/zoho-export.json (run zoho-export.mjs first,
        a day after the wave went out: bounce notices can take hours to arrive)

Steps:
    1. split, then  zoho-feeder.mjs build --plan=... --emails=... --only=wave1-gmail.txt ...
    2. the day after: zoho-export.mjs, then  waves.py bounces wave1-gmail.txt
    3. if it says go:  zoho-feeder.mjs add --plan=... --emails=... --only=wave2-rest.txt
"""
import json, os, sys
from datetime import datetime

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
PAST_GMAIL = 0.05            # gmail bounce rate in the Nov–Dec 2026 campaigns
STOP_AT = 0.10               # twice that: the list or the sender has a problem


def split(path):
    emails = sorted({e["to"].strip().lower() for e in json.load(open(path))["emails"]})
    gmail = [e for e in emails if e.endswith("@gmail.com")]
    rest = [e for e in emails if not e.endswith("@gmail.com")]
    d = os.path.dirname(os.path.abspath(path))
    for name, lst in (("wave1-gmail.txt", gmail), ("wave2-rest.txt", rest)):
        open(os.path.join(d, name), "w").write("\n".join(lst) + "\n")
        print(f"{len(lst):5}  → {os.path.join(d, name)}")


def bounces(path, since=None):
    wave = {l.strip().lower() for l in open(path) if l.strip()}
    z = json.load(open(f"{ROOT}/scripts/output/zoho-export.json"))
    print("zoho export from", z["exportedAt"])
    sent, bounced = set(), set()
    for m in z["messages"]:
        when = m.get("sentAt") or m.get("receivedAt") or ""
        if since and str(when)[:10] < since: continue
        if m["from"] == z["account"]:
            sent |= {a.lower() for a in m["to"]} & wave
        elif "failed" in m and m.get("kind", "bounce") == "bounce":
            bounced |= {a.lower() for a in m["failed"]} & wave
    if not sent:
        sys.exit("none of these addresses shows as sent yet — run zoho-export.mjs after the wave goes out")
    rate = len(bounced) / len(sent)
    print(f"sent {len(sent)} of {len(wave)} · bounced {len(bounced)} · {rate:.1%} (gmail was {PAST_GMAIL:.0%} before)")
    if rate >= STOP_AT:
        print(f"STOP: {rate:.1%} is at least {STOP_AT:.0%}. Don't add wave 2; look at the bounce reasons first.")
    else:
        print("GO: bounces look normal — add wave 2.")
    for a in sorted(bounced): print("  bounced:", a)


if __name__ == "__main__":
    if len(sys.argv) < 3 or sys.argv[1] not in ("split", "bounces"): sys.exit(__doc__)
    if sys.argv[1] == "split": split(sys.argv[2])
    else: bounces(sys.argv[2], sys.argv[sys.argv.index("--since") + 1] if "--since" in sys.argv else None)
