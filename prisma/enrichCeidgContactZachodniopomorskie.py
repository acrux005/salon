#!/usr/bin/env python3
"""Fill phone/email/website from CEIDG for zachodniopomorskie catalog cities.

UPDATE kontakt contact fields only.
Never changes name/slug/city/isPublished.
Never overwrites existing phone/email/website.
Never touches claimed Kołobrzeg partners.
Skips rows that already have phone AND email (missing www alone is not worth another API hit).
"""
from __future__ import annotations

import json
import socket
import sqlite3
import time
import urllib.error
import urllib.request
from http.client import IncompleteRead
from pathlib import Path

DB = "/www/wwwroot/zabiegi.odart.pl/frontend/prisma/dev.db"
API_FIRM = "https://dane.biznes.gov.pl/api/ceidg/v3/firma/"
SLEEP_S = 5.2

# Published / area cities already in catalog for zachodniopomorskie
CITIES = [
    "Szczecin",
    "Stargard",
    "Świnoujście",
    "Police",
    "Wałcz",
    "Goleniów",
    "Gryfino",
    "Nowogard",
    "Gryfice",
    "Choszczno",
    "Drawsko Pomorskie",
    "Sławno",
]

PARTNER_SLUGS = {
    "malbeauty",
    "anna-wronska-makijaz-permanentny",
    "beauty-room",
    "czar-centrum-mocy",
    "makeupownia-emilia-lorych",
}


def token() -> str:
    for path in (
        Path("/www/wwwroot/salon.odart.pl/.env.local"),
        Path("/www/wwwroot/salon.odart.pl/.env"),
    ):
        if not path.exists():
            continue
        for line in path.read_text().splitlines():
            if line.startswith("CEIDG_API_TOKEN="):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise SystemExit("Brak CEIDG_API_TOKEN")


def fetch_detail(tok: str, ceidg_id: str) -> dict:
    req = urllib.request.Request(
        API_FIRM + ceidg_id,
        headers={"Authorization": "Bearer " + tok, "Accept": "application/json"},
    )
    for attempt in range(8):
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.loads(r.read().decode())
        except (socket.timeout, TimeoutError, urllib.error.URLError, IncompleteRead, json.JSONDecodeError, OSError) as e:
            if isinstance(e, urllib.error.HTTPError) and e.code not in (429, 503):
                raise
            if attempt < 7:
                wait = min(120, 15 * (attempt + 1))
                print(f"  retry {ceidg_id[:8]} {type(e).__name__}, wait {wait}s", flush=True)
                time.sleep(wait)
                continue
            raise
    raise RuntimeError("fetch failed")


def firm_record(det: dict) -> dict:
    firma = det.get("firma")
    if isinstance(firma, list) and firma:
        rec = firma[0]
    elif isinstance(firma, dict):
        rec = firma
    else:
        rec = det
    return rec if isinstance(rec, dict) else {}


def clean_phone(raw: object) -> str | None:
    if not isinstance(raw, str):
        return None
    s = raw.strip()
    if not s:
        return None
    digits = "".join(c for c in s if c.isdigit())
    if len(digits) < 9:
        return None
    return s


def clean_email(raw: object) -> str | None:
    if not isinstance(raw, str):
        return None
    s = raw.strip()
    if "@" in s and "." in s and " " not in s:
        return s
    return None


def clean_www(raw: object) -> str | None:
    if not isinstance(raw, str):
        return None
    s = raw.strip()
    if not s:
        return None
    if s.startswith("http://") or s.startswith("https://"):
        return s
    if "." in s and " " not in s:
        return "https://" + s
    return None


def snapshot_partners(conn: sqlite3.Connection):
    q = ",".join("?" * len(PARTNER_SLUGS))
    return list(conn.execute(
        f"SELECT id, slug, name, city, isPublished, kontakt FROM Clinic WHERE slug IN ({q})",
        tuple(PARTNER_SLUGS),
    ))


def main() -> None:
    tok = token()
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    before = snapshot_partners(conn)
    print("partners", [(r["slug"], r["isPublished"]) for r in before], flush=True)

    placeholders = ",".join("?" * len(CITIES))
    rows = list(conn.execute(
        f"SELECT id, slug, city, kontakt FROM Clinic WHERE isPublished=1 AND city IN ({placeholders}) ORDER BY city, name",
        CITIES,
    ))
    filled_phone = filled_email = filled_www = skipped = no_id = errors = partner_skip = 0
    checked = 0
    by_city: dict[str, dict[str, int]] = {}

    for r in rows:
        if r["slug"] in PARTNER_SLUGS:
            partner_skip += 1
            continue
        try:
            k = json.loads(r["kontakt"] or "{}")
        except Exception:
            k = {}
        ceidg_id = str(k.get("ceidgId") or "").strip()
        if not ceidg_id:
            no_id += 1
            continue
        need_phone = not str(k.get("phone") or "").strip()
        need_email = not str(k.get("email") or "").strip()
        need_www = not str(k.get("website") or "").strip()
        # Only hit API when phone or email missing (www alone is almost never present in CEIDG).
        if not need_phone and not need_email:
            skipped += 1
            continue
        checked += 1
        city = r["city"]
        by_city.setdefault(city, {"checked": 0, "phone": 0, "email": 0, "www": 0})
        by_city[city]["checked"] += 1
        try:
            det = fetch_detail(tok, ceidg_id)
        except Exception as e:
            print(f"  FAIL {r['slug']}: {type(e).__name__}", flush=True)
            errors += 1
            time.sleep(SLEEP_S)
            continue
        rec = firm_record(det)
        changed = False
        if need_phone:
            phone = clean_phone(rec.get("telefon"))
            if phone:
                k["phone"] = phone
                filled_phone += 1
                by_city[city]["phone"] += 1
                changed = True
        if need_email:
            email = clean_email(rec.get("email"))
            if email:
                k["email"] = email
                filled_email += 1
                by_city[city]["email"] += 1
                changed = True
        if need_www:
            www = clean_www(rec.get("www"))
            if www:
                k["website"] = www
                filled_www += 1
                by_city[city]["www"] += 1
                changed = True
        if changed:
            conn.execute(
                "UPDATE Clinic SET kontakt=? WHERE id=? AND slug=?",
                (json.dumps(k, ensure_ascii=False), r["id"], r["slug"]),
            )
            conn.commit()
        if checked % 10 == 0:
            print(
                f"  progress {checked} phone+{filled_phone} mail+{filled_email} www+{filled_www}",
                flush=True,
            )
        time.sleep(SLEEP_S)

    after = {x["id"]: x for x in snapshot_partners(conn)}
    for x in before:
        a = after.get(x["id"])
        if (
            not a
            or a["slug"] != x["slug"]
            or a["name"] != x["name"]
            or a["isPublished"] != x["isPublished"]
            or a["kontakt"] != x["kontakt"]
        ):
            raise SystemExit(f"ERROR partner mutated {x['slug']}")

    print("by_city", by_city, flush=True)
    print(
        f"DONE checked={checked} phone+{filled_phone} email+{filled_email} www+{filled_www} "
        f"already_complete={skipped} no_ceidg={no_id} partners_skipped={partner_skip} errors={errors}",
        flush=True,
    )


if __name__ == "__main__":
    main()
