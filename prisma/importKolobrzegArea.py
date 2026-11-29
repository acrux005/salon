#!/usr/bin/env python3
"""CEIDG 9602Z: Kołobrzeg miasto + gmina + okolice, Białogard, Koszalin.

INSERT only. Never updates existing rows (especially the 12 Kołobrzeg clinics).
"""
from __future__ import annotations

import json
import re
import secrets
import socket
import sqlite3
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

DB = "/www/wwwroot/zabiegi.odart.pl/frontend/prisma/dev.db"
API = "https://dane.biznes.gov.pl/api/ceidg/v3/firmy"
PKD = "9602Z"
LIMIT = 25
SLEEP_S = 4.8

# (kind, value) — kind is CEIDG query param
QUERIES = [
    ("miasto", "Kołobrzeg"),
    ("gmina", "Kołobrzeg"),
    ("miasto", "Ustronie Morskie"),
    ("miasto", "Grzybowo"),
    ("miasto", "Dźwirzyno"),
    ("miasto", "Gościno"),
    ("miasto", "Karlino"),
    ("miasto", "Dygowo"),
    ("miasto", "Mielno"),
    ("miasto", "Białogard"),
    ("miasto", "Koszalin"),
]

KEEP_RE = re.compile(
    r"kosmet|beauty|nails?|\bnail\b|paznok|rzes\b|rzęs|brwi|makija|makeup|make[\s-]?up|"
    r"urod|salon spa|\bspa\b|podolog|wizaz|wizaż|manicur|pedicur|\bmani\b|"
    r"lash|brow|henna|kosmetolog|estetyc|estetic|piekn|piękn|permanent|\bpmu\b|"
    r"depil|mezoter|visage|hybryd|neonail|gabinet kosmet|stylizac|solarium|"
    r"cosmet|fryzjer|barber|\bhair\b|fryzur|zaklad fryzj|zakład fryzj|"
    r"diamond skin|\bskin\b|glamour|babski|kobiecy|\bclinic\b|yasumi|nowa ty|"
    r"wizerunk|malowania|new look|metamorfoza|gracja|pink studio|nice eyes|"
    r"wishface|pearls|belleza",
    re.I,
)
DROP_RE = re.compile(
    r"rower|\bbike\b|nieruchom|dent|protety|stomat|\bkancelar|ubezpiec|komornik|"
    r"budowl|mechanik|\bauto\b|akumulator|wedkarsk|wędkarsk|komputerow|"
    r"educator|pielegniarsk|pielęgniarsk|trener|\bdiet\b|smart diet|"
    r"pracownia protet|wynajem pokoi|osrodek wczas|ośrodek wczas|remontowo|"
    r"instalatorstwo|\bgeo-sea\b",
    re.I,
)

CITY_SLUG = {
    "Kołobrzeg": "kolobrzeg",
    "Ustronie Morskie": "ustronie-morskie",
    "Grzybowo": "grzybowo",
    "Dźwirzyno": "dzwirzyno",
    "Zieleniewo": "zieleniewo",
    "Gościno": "goscino",
    "Karlino": "karlino",
    "Dygowo": "dygowo",
    "Mielno": "mielno",
    "Białogard": "bialogard",
    "Koszalin": "koszalin",
    "Sianożęty": "sianozety",
}


def fold(s: str) -> str:
    s = unicodedata.normalize("NFKD", (s or "").lower())
    return "".join(c for c in s if not unicodedata.combining(c))


def classify(name: str) -> str:
    n = fold(name)
    if DROP_RE.search(n) and not KEEP_RE.search(n):
        return "drop"
    if KEEP_RE.search(n):
        return "keep"
    return "uncertain"


def slugify(name: str, city_slug: str) -> str:
    s = fold(name)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:48].strip("-")
    if not s:
        s = "salon"
    return f"{s}-{city_slug}"


def token() -> str:
    for path in (
        Path("/www/wwwroot/salon.odart.pl/.env.local"),
        Path("/www/wwwroot/salon.odart.pl/.env"),
    ):
        for line in path.read_text().splitlines():
            if line.startswith("CEIDG_API_TOKEN="):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise SystemExit("Brak CEIDG_API_TOKEN")


def format_address(addr: dict | None, city: str) -> str:
    if not addr:
        return city
    ulica = (addr.get("ulica") or "").strip()
    bud = (addr.get("budynek") or "").strip()
    lok = (addr.get("lokal") or "").strip()
    street = " ".join(x for x in [ulica, bud] if x)
    if lok:
        street = f"{street} lok. {lok}".strip()
    kod = (addr.get("kod") or "").strip()
    miasto = (addr.get("miasto") or city).strip()
    parts = [p for p in [street, " ".join(x for x in [kod, miasto] if x)] if p]
    return ", ".join(parts) if parts else city


def fetch_page(tok: str, kind: str, value: str, page: int) -> dict:
    q = urllib.parse.urlencode(
        {kind: value, "pkd": PKD, "status": "AKTYWNY", "page": page, "limit": LIMIT}
    )
    req = urllib.request.Request(
        API + "?" + q,
        headers={"Authorization": "Bearer " + tok, "Accept": "application/json"},
    )
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.loads(r.read().decode())
        except (socket.timeout, TimeoutError, urllib.error.URLError) as e:
            if attempt < 5:
                wait = 15 * (attempt + 1)
                print(f"  timeout {e}, wait {wait}s", flush=True)
                time.sleep(wait)
                continue
            raise
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and attempt < 5:
                wait = 20 * (attempt + 1)
                print(f"  HTTP {e.code}, wait {wait}s", flush=True)
                time.sleep(wait)
                continue
            raise
    raise RuntimeError("fetch failed")


def fetch_query(tok: str, kind: str, value: str) -> list[dict]:
    by_id: dict[str, dict] = {}
    page = 0
    while True:
        data = fetch_page(tok, kind, value, page)
        firmy = data.get("firmy") or []
        for f in firmy:
            fid = f.get("id")
            if fid:
                by_id[fid] = f
        count = int(data.get("count") or 0)
        print(f"  {kind}={value} page {page}: +{len(firmy)} (count={count}, unique={len(by_id)})", flush=True)
        if not firmy or (page + 1) * LIMIT >= count:
            break
        page += 1
        time.sleep(SLEEP_S)
    time.sleep(SLEEP_S)
    return list(by_id.values())


def unique_slug(conn: sqlite3.Connection, base: str) -> str:
    slug = base
    n = 2
    while conn.execute("SELECT 1 FROM Clinic WHERE slug=?", (slug,)).fetchone():
        slug = f"{base}-{n}"
        n += 1
        if n > 80:
            slug = f"{base}-{secrets.token_hex(3)}"
            break
    return slug


def main() -> None:
    tok = token()
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row

    protected = list(
        conn.execute(
            "SELECT id, slug, name, city, isPublished, kontakt FROM Clinic WHERE city IN ('Kołobrzeg','Koszalin','Mielno','Białogard')"
        )
    )
    protected_ids = {r["id"] for r in protected}
    print("protected rows", len(protected_ids), flush=True)

    existing_nips = set()
    existing_ceidg = set()
    for r in conn.execute("SELECT slug, kontakt FROM Clinic"):
        try:
            k = json.loads(r["kontakt"] or "{}")
        except Exception:
            k = {}
        nip = str(k.get("nip") or "").strip()
        if nip:
            existing_nips.add(nip)
        cid = str(k.get("ceidgId") or "").strip()
        if cid:
            existing_ceidg.add(cid)

    firms_by_id: dict[str, dict] = {}
    for kind, value in QUERIES:
        print(f"\n=== {kind} {value} ===", flush=True)
        for f in fetch_query(tok, kind, value):
            fid = f.get("id")
            if fid:
                firms_by_id[fid] = f

    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    inserted = published = skipped = 0
    by_city: dict[str, int] = {}

    for f in firms_by_id.values():
        name = (f.get("nazwa") or "").strip()
        if not name:
            continue
        addr = f.get("adresDzialalnosci") or {}
        city = (addr.get("miasto") or "").strip() or "Kołobrzeg"
        owner = f.get("wlasciciel") or {}
        nip = str(owner.get("nip") or "").strip()
        fid = str(f.get("id") or "").strip()
        if fid and fid in existing_ceidg:
            skipped += 1
            continue
        if nip and nip in existing_nips:
            skipped += 1
            continue
        bucket = classify(name)
        publish = bucket == "keep"
        city_slug = CITY_SLUG.get(city, fold(city).replace(" ", "-"))
        slug = unique_slug(conn, slugify(name, city_slug))
        kontakt = {
            "address": format_address(addr, city),
            "listingSource": "ceidg",
            "listingCity": city,
            "ceidgId": fid,
            "nip": nip or None,
            "regon": owner.get("regon"),
            "effectsSection": {"enabled": False},
            "aboutSection": {"enabled": False, "paragraphs": []},
            "faqSection": {"enabled": False, "items": []},
            "bookingUrl": f"/portal/gabinet/{slug}/przejmij",
        }
        desc = (
            f"{name} — salon / gabinet w {city}. Profil niezweryfikowany. "
            "Informacje opracowano na podstawie publicznie dostępnych danych (CEIDG)."
        )
        cid = "c" + secrets.token_hex(12)
        conn.execute(
            """
            INSERT INTO Clinic (
              id, slug, name, city, description, rating, reviewCount,
              specializations, matchingTags, treatmentIds, kontakt, avatarUrl,
              isPublished, cosmoStaffId, workingHours, bookingPhoneOnly, updatedAt
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            """,
            (
                cid, slug, name, city, desc, 0, 0, "[]", "[]", "[]",
                json.dumps(kontakt, ensure_ascii=False), None,
                1 if publish else 0, None, None, 1, now,
            ),
        )
        inserted += 1
        if publish:
            published += 1
            by_city[city] = by_city.get(city, 0) + 1
        if nip:
            existing_nips.add(nip)
        if fid:
            existing_ceidg.add(fid)

    conn.commit()

    after = list(
        conn.execute(
            "SELECT id, slug, name, city, isPublished FROM Clinic WHERE city IN ('Kołobrzeg','Koszalin','Mielno','Białogard')"
        )
    )
    after_by_id = {r["id"]: r for r in after}
    for r in protected:
        a = after_by_id.get(r["id"])
        if not a:
            raise SystemExit(f"ERROR: missing protected clinic {r['slug']}")
        if a["slug"] != r["slug"] or a["name"] != r["name"] or a["isPublished"] != r["isPublished"]:
            raise SystemExit(f"ERROR: protected clinic mutated {r['slug']}")

    print("\ninserted", inserted, "published", published, "skipped_existing", skipped)
    print("published by city", by_city)
    for city in ("Kołobrzeg", "Koszalin", "Białogard", "Mielno", "Grzybowo", "Dźwirzyno", "Ustronie Morskie", "Gościno", "Karlino"):
        row = conn.execute(
            "SELECT COUNT(*) n, SUM(isPublished) p FROM Clinic WHERE city=?", (city,)
        ).fetchone()
        print(city, {"n": row[0], "p": row[1]})


if __name__ == "__main__":
    main()
