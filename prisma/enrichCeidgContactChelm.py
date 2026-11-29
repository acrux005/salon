#!/usr/bin/env python3
"""Fill phone/email/website from CEIDG firm detail for Chełm only.

UPDATE kontakt contact fields only. Never changes name/slug/city/isPublished.
Never touches Kołobrzeg. Does not overwrite existing phone/email/website.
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
CITY = "Chełm"
PROTECTED = ("Kołobrzeg",)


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


def snapshot_protected(conn: sqlite3.Connection):
    q = ",".join("?" * len(PROTECTED))
    return list(conn.execute(
        f"SELECT id, slug, name, isPublished, kontakt FROM Clinic WHERE city IN ({q})",
        PROTECTED,
    ))


def main() -> None:
    tok = token()
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    before = snapshot_protected(conn)
    print("protected", len(before), flush=True)

    rows = list(conn.execute(
        "SELECT id, slug, kontakt FROM Clinic WHERE city=? AND isPublished=1",
        (CITY,),
    ))
    filled_phone = filled_email = filled_www = skipped = no_id = errors = 0
    checked = 0

    for r in rows:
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
        if not (need_phone or need_email or need_www):
            skipped += 1
            continue
        checked += 1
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
                changed = True
        if need_email:
            email = clean_email(rec.get("email"))
            if email:
                k["email"] = email
                filled_email += 1
                changed = True
        if need_www:
            www = clean_www(rec.get("www"))
            if www:
                k["website"] = www
                filled_www += 1
                changed = True
        if changed:
            conn.execute(
                "UPDATE Clinic SET kontakt=? WHERE id=? AND city=?",
                (json.dumps(k, ensure_ascii=False), r["id"], CITY),
            )
            conn.commit()
        if checked % 10 == 0:
            print(f"  progress {checked} phone+{filled_phone} mail+{filled_email} www+{filled_www}", flush=True)
        time.sleep(SLEEP_S)

    after = {x["id"]: x for x in snapshot_protected(conn)}
    for x in before:
        a = after.get(x["id"])
        if not a or a["slug"] != x["slug"] or a["name"] != x["name"] or a["isPublished"] != x["isPublished"] or a["kontakt"] != x["kontakt"]:
            raise SystemExit(f"ERROR protected mutated {x['slug']}")

    print(
        f"DONE checked={checked} phone+{filled_phone} email+{filled_email} www+{filled_www} "
        f"already_complete={skipped} no_ceidg={no_id} errors={errors}",
        flush=True,
    )


if __name__ == "__main__":
    main()
