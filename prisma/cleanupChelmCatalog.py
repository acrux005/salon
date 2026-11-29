#!/usr/bin/env python3
"""Unpublish non-beauty Chełm listings and merge obvious duplicates.

ONLY touches Clinic rows with city == 'Chełm'. Never updates Kołobrzeg.
"""
from __future__ import annotations

import json
import re
import sqlite3
import unicodedata
from datetime import datetime, timezone

DB = "/www/wwwroot/zabiegi.odart.pl/frontend/prisma/dev.db"
CITY = "Chełm"

KEEP_RE = re.compile(
    r"kosmet|beauty|nails?|\bnail\b|paznok|rzes\b|rzęs|brwi|makija|makeup|make[\s-]?up|"
    r"urod|salon spa|\bspa\b|podolog|wizaz|wizaż|manicur|pedicur|\bmani\b|"
    r"lash|brow|henna|kosmetolog|estetyc|estetic|piekn|piękn|permanent|\bpmu\b|"
    r"depil|mezoter|visage|hybryd|neonail|gabinet kosmet|stylizac|solarium|"
    r"cosmet|fryzjer|barber|\bhair\b|fryzur|zaklad fryzj|zakład fryzj|"
    r"diamond skin|\bskin\b|glamour|babski|kobiecy|\bclinic\b|yasumi|nowa ty|"
    r"wizerunk|malowania|new look|metamorfoza|gracja|pink studio|nice eyes|"
    r"babeczki|iris\b|nowoczesn",
    re.I,
)
DROP_RE = re.compile(
    r"rower|\bbike\b|nieruchom|dent|protety|stomat|\bkancelar|ubezpiec|komornik|"
    r"budowl|mechanik|\bauto\b|akumulator|wedkarsk|wędkarsk|komputerow|"
    r"educator|pielegniarsk|pielęgniarsk|trener|\bdiet\b|smart diet|"
    r"pracownia protet",
    re.I,
)

# public_ceidg card slug -> official CEIDG slug (same business)
MERGE = {
    "iris-alicja-kierska-chelm": "gabinet-kosmetyczny-iris-alicja-kierska-chelm",
    "nowoczesna-kosmetyka-fedorczuk-chelm": "gabinet-nowoczesnej-kosmetyki-joanna-fedor-chelm",
    "kuznia-piekna-pleskot-chelm": "kuznia-piekna-salon-kosmetyczno-podologicz-chelm",
    "alina-bem-nails-chelm": "studio-alina-bem-nails-chelm",
    "livrette-elzbieta-lewczuk-chelm": "salon-urody-livrette-elzbieta-lewczuk-chelm",
    "iwona-betlinska-chelm": "uslugi-kosmetyczne-iwona-betlinska-chelm",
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


def main() -> None:
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    kol_before = conn.execute(
        "SELECT COUNT(*) n, SUM(isPublished) p FROM Clinic WHERE city = 'Kołobrzeg'"
    ).fetchone()
    rows = list(
        conn.execute(
            "SELECT id, slug, name, city, isPublished, kontakt FROM Clinic WHERE city = ?",
            (CITY,),
        )
    )
    by_slug = {r["slug"]: r for r in rows}

    drop_ids, uncertain_ids, keep_ids = [], [], []
    for r in rows:
        bucket = classify(r["name"])
        if bucket == "drop":
            drop_ids.append(r["id"])
        elif bucket == "uncertain":
            uncertain_ids.append(r["id"])
        else:
            keep_ids.append(r["id"])

    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    unpublish_ids = set(drop_ids + uncertain_ids)

    # Merge duplicates: copy phone onto CEIDG row, unpublish public card
    merged = []
    for src_slug, dst_slug in MERGE.items():
        src = by_slug.get(src_slug)
        dst = by_slug.get(dst_slug)
        if not src or not dst:
            print("MERGE skip missing", src_slug, dst_slug)
            continue
        src_k = json.loads(src["kontakt"] or "{}")
        dst_k = json.loads(dst["kontakt"] or "{}")
        phone = src_k.get("phone")
        if phone and not dst_k.get("phone"):
            dst_k["phone"] = phone
            dst_k["phoneFromDuplicate"] = src_slug
            conn.execute(
                "UPDATE Clinic SET kontakt = ?, updatedAt = ? WHERE id = ? AND city = ?",
                (json.dumps(dst_k, ensure_ascii=False), now, dst["id"], CITY),
            )
        unpublish_ids.add(src["id"])
        merged.append((src_slug, dst_slug, phone))

    # Never unpublish claimed (email verified) Chełm profiles
    claimed = {
        r["clinicId"]
        for r in conn.execute(
            "SELECT clinicId FROM ClinicAccount WHERE emailVerifiedAt IS NOT NULL"
        )
    }
    unpublish_ids -= claimed

    ids = list(unpublish_ids)
    if ids:
        q = ",".join("?" * len(ids))
        conn.execute(
            f"UPDATE Clinic SET isPublished = 0, updatedAt = ? WHERE city = ? AND id IN ({q})",
            [now, CITY, *ids],
        )
    conn.commit()

    kol_after = conn.execute(
        "SELECT COUNT(*) n, SUM(isPublished) p FROM Clinic WHERE city = 'Kołobrzeg'"
    ).fetchone()
    chelm = conn.execute(
        "SELECT COUNT(*) n, SUM(isPublished) p FROM Clinic WHERE city = ?", (CITY,)
    ).fetchone()

    print("Chełm total", chelm["n"], "published", chelm["p"])
    print("classified keep", len(keep_ids), "drop", len(drop_ids), "uncertain", len(uncertain_ids))
    print("unpublished this run", len(ids))
    print("merged", merged)
    print("Kołobrzeg before", dict(kol_before), "after", dict(kol_after))
    if kol_before["n"] != kol_after["n"] or kol_before["p"] != kol_after["p"]:
        raise SystemExit("ERROR: Kołobrzeg changed")

    print("\n--- unpublished drop ---")
    for r in rows:
        if r["id"] in drop_ids:
            print(" DROP", r["name"])
    print("\n--- unpublished uncertain ---")
    for r in rows:
        if r["id"] in uncertain_ids:
            print(" UNC", r["name"])
    print("\n--- still published sample ---")
    pub = conn.execute(
        "SELECT name FROM Clinic WHERE city = ? AND isPublished = 1 ORDER BY name",
        (CITY,),
    ).fetchall()
    for r in pub:
        print(" +", r["name"])


if __name__ == "__main__":
    main()
