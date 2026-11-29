#!/usr/bin/env python3
"""CEIDG 9602Z import for remaining zachodniopomorskie cities.

INSERT only. Never updates existing rows.
Never mutates already filled catalog cities / partners.
Uses miasto=...; for a city that times out, retries via gmina=.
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
from http.client import IncompleteRead
from pathlib import Path

DB = "/www/wwwroot/zabiegi.odart.pl/frontend/prisma/dev.db"
API = "https://dane.biznes.gov.pl/api/ceidg/v3/firmy"
PKD = "9602Z"
LIMIT = 25
SLEEP_S = 5.5

CITIES = [
    {"name": "Szczecin", "slug": "szczecin"},
    {"name": "Stargard", "slug": "stargard"},
    {"name": "Świnoujście", "slug": "swinoujscie"},
    {"name": "Police", "slug": "police"},
    {"name": "Wałcz", "slug": "walcz"},
    {"name": "Goleniów", "slug": "goleniow"},
    {"name": "Gryfino", "slug": "gryfino"},
    {"name": "Nowogard", "slug": "nowogard"},
    {"name": "Gryfice", "slug": "gryfice"},
    {"name": "Choszczno", "slug": "choszczno"},
    {"name": "Drawsko Pomorskie", "slug": "drawsko-pomorskie"},
    {"name": "Sławno", "slug": "slawno"},
]

PROTECTED_CITIES = {
    "Kołobrzeg", "Chełm", "Legnica", "Jastrzębie-Zdrój", "Giżycko",
    "Koszalin", "Białogard", "Wrocław", "Bydgoszcz", "Gdańsk", "Łódź",
    "Rybnik", "Oleśnica", "Skierniewice", "Reda", "Katowice",
    "Karlino", "Ustronie Morskie", "Gościno", "Zieleniewo", "Dygowo",
    "Niekanin", "Grzybowo", "Mielno", "Budzistowo", "Dźwirzyno",
}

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
        if not path.exists():
            continue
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
    for attempt in range(12):
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.loads(r.read().decode())
        except (socket.timeout, TimeoutError, urllib.error.URLError, IncompleteRead, json.JSONDecodeError, OSError) as e:
            if isinstance(e, urllib.error.HTTPError) and e.code not in (429, 503):
                raise
            if attempt < 11:
                wait = min(180, 20 * (attempt + 1))
                print(f"  retry {type(e).__name__} {e}, wait {wait}s", flush=True)
                time.sleep(wait)
                continue
            raise
    raise RuntimeError("fetch failed")


def fetch_city_firms(tok: str, city: str) -> list[dict]:
    kinds = ["miasto", "gmina"]
    last_err = None
    for kind in kinds:
        by_id: dict[str, dict] = {}
        page = 0
        try:
            while True:
                data = fetch_page(tok, kind, city, page)
                firmy = data.get("firmy") or []
                for f in firmy:
                    fid = f.get("id")
                    if fid:
                        by_id[fid] = f
                count = int(data.get("count") or 0)
                print(
                    f"  {kind}={city} page {page}: +{len(firmy)} (count={count}, unique={len(by_id)})",
                    flush=True,
                )
                if not firmy or (page + 1) * LIMIT >= count:
                    break
                page += 1
                time.sleep(SLEEP_S)
            time.sleep(SLEEP_S)
            if by_id:
                return list(by_id.values())
        except Exception as e:
            last_err = e
            print(f"  {kind}={city} FAILED: {type(e).__name__} {e}", flush=True)
            time.sleep(20)
            continue
    if last_err:
        raise last_err
    return []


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


def snapshot_protected(conn: sqlite3.Connection):
    q = ",".join("?" * len(PROTECTED_CITIES))
    return list(conn.execute(
        f"SELECT id, slug, name, city, isPublished, kontakt FROM Clinic WHERE city IN ({q})",
        tuple(PROTECTED_CITIES),
    ))


def assert_protected(conn: sqlite3.Connection, before) -> None:
    after = {r["id"]: r for r in snapshot_protected(conn)}
    for r in before:
        a = after.get(r["id"])
        if not a:
            raise SystemExit(f"ERROR: missing protected clinic {r['slug']}")
        if a["slug"] != r["slug"] or a["name"] != r["name"] or a["isPublished"] != r["isPublished"] or a["kontakt"] != r["kontakt"]:
            raise SystemExit(f"ERROR: protected clinic mutated {r['slug']}")


def main() -> None:
    tok = token()
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    before = snapshot_protected(conn)
    print("protected rows", len(before), flush=True)

    existing_nips = set()
    existing_ceidg = set()
    for r in conn.execute("SELECT kontakt FROM Clinic"):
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

    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")

    for city in CITIES:
        print("\n===", city["name"], "===", flush=True)
        try:
            firms = fetch_city_firms(tok, city["name"])
        except Exception as e:
            print(f"  CITY FAILED {city['name']}: {type(e).__name__} {e}", flush=True)
            continue
        inserted = published = skipped = dropped = uncertain = 0
        for f in firms:
            name = (f.get("nazwa") or "").strip()
            if not name:
                continue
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
            if bucket == "drop":
                dropped += 1
            elif bucket == "uncertain":
                uncertain += 1
            publish = bucket == "keep"
            slug = unique_slug(conn, slugify(name, city["slug"]))
            addr = f.get("adresDzialalnosci") or {}
            # keep catalog city as requested city when address city empty
            listing_city = (addr.get("miasto") or "").strip() or city["name"]
            # if CEIDG returns different suburb, still store real city from address
            kontakt = {
                "address": format_address(addr, listing_city),
                "listingSource": "ceidg",
                "listingCity": listing_city,
                "ceidgId": fid,
                "nip": nip or None,
                "regon": owner.get("regon"),
                "effectsSection": {"enabled": False},
                "aboutSection": {"enabled": False, "paragraphs": []},
                "faqSection": {"enabled": False, "items": []},
                "bookingUrl": f"/portal/gabinet/{slug}/przejmij",
            }
            desc = (
                f"{name} — salon / gabinet w {listing_city}. Profil niezweryfikowany. "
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
                    cid, slug, name, listing_city, desc, 0, 0, "[]", "[]", "[]",
                    json.dumps(kontakt, ensure_ascii=False), None,
                    1 if publish else 0, None, None, 1, now,
                ),
            )
            inserted += 1
            if publish:
                published += 1
            if nip:
                existing_nips.add(nip)
            if fid:
                existing_ceidg.add(fid)
        conn.commit()
        print(
            f"  inserted={inserted} published={published} skipped={skipped} "
            f"drop={dropped} uncertain={uncertain} fetched={len(firms)}",
            flush=True,
        )
        assert_protected(conn, before)

    print("\n=== summary ===", flush=True)
    for city in CITIES:
        row = conn.execute(
            "SELECT COUNT(*) n, SUM(isPublished) p FROM Clinic WHERE city=?",
            (city["name"],),
        ).fetchone()
        print(city["name"], {"n": row[0], "p": row[1]}, flush=True)
    for city in ("Kołobrzeg", "Koszalin", "Białogard", "Chełm"):
        row = conn.execute(
            "SELECT COUNT(*) n, SUM(isPublished) p FROM Clinic WHERE city=?",
            (city,),
        ).fetchone()
        print("protected", city, {"n": row[0], "p": row[1]}, flush=True)
    print("DONE", flush=True)


if __name__ == "__main__":
    main()
