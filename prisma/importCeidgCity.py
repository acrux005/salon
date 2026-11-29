#!/usr/bin/env python3
"""Import CEIDG beauty firms for selected cities. Never touches Kołobrzeg or Chełm."""
from __future__ import annotations

import json
import re
import secrets
import sqlite3
import time
import unicodedata
import socket
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

DB = "/www/wwwroot/zabiegi.odart.pl/frontend/prisma/dev.db"
API = "https://dane.biznes.gov.pl/api/ceidg/v3/firmy"
PKDS = ("9602Z", "9622Z")
LIMIT = 25
SLEEP_S = 4.6
PROTECTED = {"Kołobrzeg", "Chełm"}

KEEP_RE = re.compile(
    r"kosmet|beauty|nails?|\bnail\b|paznok|rzes\b|rzęs|brwi|makija|makeup|make[\s-]?up|"
    r"urod|salon spa|\bspa\b|podolog|wizaz|wizaż|manicur|pedicur|\bmani\b|"
    r"lash|brow|henna|kosmetolog|estetyc|estetic|piekn|piękn|permanent|\bpmu\b|"
    r"depil|mezoter|visage|hybryd|neonail|gabinet kosmet|stylizac|solarium|"
    r"cosmet|fryzjer|barber|\bhair\b|fryzur|zaklad fryzj|zakład fryzj|"
    r"diamond skin|\bskin\b|glamour|babski|kobiecy|\bclinic\b|yasumi|nowa ty|"
    r"wizerunk|malowania|new look|metamorfoza|gracja|pink studio|nice eyes",
    re.I,
)
DROP_RE = re.compile(
    r"rower|\bbike\b|nieruchom|dent|protety|stomat|\bkancelar|ubezpiec|komornik|"
    r"budowl|mechanik|\bauto\b|akumulator|wedkarsk|wędkarsk|komputerow|"
    r"educator|pielegniarsk|pielęgniarsk|trener|\bdiet\b|smart diet|"
    r"pracownia protet",
    re.I,
)

CITIES = [
    {"name": "Legnica", "slug": "legnica"},
    {"name": "Jastrzębie-Zdrój", "slug": "jastrzebie-zdroj"},
    {"name": "Giżycko", "slug": "gizycko"},
]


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
    parts = []
    ulica = (addr.get("ulica") or "").strip()
    bud = (addr.get("budynek") or "").strip()
    lok = (addr.get("lokal") or "").strip()
    street = " ".join(x for x in [ulica, bud] if x)
    if lok:
        street = f"{street} lok. {lok}".strip()
    if street:
        parts.append(street)
    kod = (addr.get("kod") or "").strip()
    miasto = (addr.get("miasto") or city).strip()
    tail = " ".join(x for x in [kod, miasto] if x)
    if tail:
        parts.append(tail)
    return ", ".join(parts) if parts else city


def fetch_page(tok: str, city: str, pkd: str, page: int) -> dict:
    q = urllib.parse.urlencode(
        {"pkd": pkd, "miasto": city, "status": "AKTYWNY", "page": page, "limit": LIMIT}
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
                print(f"  timeout {e}, wait {wait}s")
                time.sleep(wait)
                continue
            raise
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and attempt < 5:
                wait = 20 * (attempt + 1)
                print(f"  HTTP {e.code}, wait {wait}s")
                time.sleep(wait)
                continue
            raise


def fetch_city_firms(tok: str, city: str) -> list[dict]:
    by_id: dict[str, dict] = {}
    for pkd in PKDS:
        page = 0
        while True:
            data = fetch_page(tok, city, pkd, page)
            firmy = data.get("firmy") or []
            for f in firmy:
                fid = f.get("id")
                if fid:
                    by_id[fid] = f
            count = int(data.get("count") or 0)
            print(f"  {city} {pkd} page {page}: +{len(firmy)} (count={count}, unique={len(by_id)})")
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
        if n > 50:
            slug = f"{base}-{secrets.token_hex(3)}"
            break
    return slug


def main() -> None:
    tok = token()
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    kol = conn.execute("SELECT COUNT(*) n, SUM(isPublished) p FROM Clinic WHERE city='Kołobrzeg'").fetchone()
    chelm = conn.execute("SELECT COUNT(*) n, SUM(isPublished) p FROM Clinic WHERE city='Chełm'").fetchone()
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")

    existing_nips = set()
    for r in conn.execute("SELECT kontakt FROM Clinic"):
        try:
            k = json.loads(r["kontakt"] or "{}")
        except Exception:
            k = {}
        nip = str(k.get("nip") or "").strip()
        if nip:
            existing_nips.add(nip)

    for city in CITIES:
        if city["name"] in PROTECTED:
            raise SystemExit(f"refusing protected city {city['name']}")
        print("\n===", city["name"], "===")
        firms = fetch_city_firms(tok, city["name"])
        inserted = published = skipped = 0
        for f in firms:
            name = (f.get("nazwa") or "").strip()
            if not name:
                continue
            owner = f.get("wlasciciel") or {}
            nip = str(owner.get("nip") or "").strip()
            if nip and nip in existing_nips:
                skipped += 1
                continue
            bucket = classify(name)
            publish = bucket == "keep"
            slug = unique_slug(conn, slugify(name, city["slug"]))
            addr = format_address(f.get("adresDzialalnosci"), city["name"])
            kontakt = {
                "address": addr,
                "listingSource": "ceidg",
                "listingCity": city["name"],
                "ceidgId": f.get("id"),
                "nip": nip or None,
                "regon": owner.get("regon"),
                "effectsSection": {"enabled": False},
                "aboutSection": {"enabled": False, "paragraphs": []},
                "faqSection": {"enabled": False, "items": []},
                "bookingUrl": f"/portal/gabinet/{slug}/przejmij",
            }
            desc = (
                f"{name} — salon / gabinet w {city['name']}. Profil niezweryfikowany. "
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
                    cid,
                    slug,
                    name,
                    city["name"],
                    desc,
                    0,
                    0,
                    "[]",
                    "[]",
                    "[]",
                    json.dumps(kontakt, ensure_ascii=False),
                    None,
                    1 if publish else 0,
                    None,
                    None,
                    1,
                    now,
                ),
            )
            inserted += 1
            if publish:
                published += 1
            if nip:
                existing_nips.add(nip)
        conn.commit()
        print(f"  inserted={inserted} published={published} skipped_existing_nip={skipped} fetched={len(firms)}")

    kol2 = conn.execute("SELECT COUNT(*) n, SUM(isPublished) p FROM Clinic WHERE city='Kołobrzeg'").fetchone()
    chelm2 = conn.execute("SELECT COUNT(*) n, SUM(isPublished) p FROM Clinic WHERE city='Chełm'").fetchone()
    print("\nKołobrzeg", dict(kol), "->", dict(kol2))
    print("Chełm", dict(chelm), "->", dict(chelm2))
    if dict(kol) != dict(kol2) or dict(chelm) != dict(chelm2):
        raise SystemExit("ERROR: protected cities changed")
    for city in CITIES:
        row = conn.execute(
            "SELECT COUNT(*) n, SUM(isPublished) p FROM Clinic WHERE city=?",
            (city["name"],),
        ).fetchone()
        print(city["name"], dict(row))


if __name__ == "__main__":
    main()
