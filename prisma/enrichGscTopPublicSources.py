#!/usr/bin/env python3
"""Enrich top GSC CEIDG clinic cards from free public sources (no paid APIs).

Updates kontakt JSON (phone/email/website/facebook/instagram/hours note) and
bookingPhoneOnly / workingHours when verified. Never overwrites existing phone.
Never calls CEIDG / Google / Booksy paid APIs — curated from public WWW/katalogi.
"""
from __future__ import annotations

import json
import sqlite3
from pathlib import Path

DB = Path("/www/wwwroot/zabiegi.odart.pl/frontend/prisma/dev.db")

# Mon..Sun — empty open/close = closed
def week(mon=None, tue=None, wed=None, thu=None, fri=None, sat=None, sun=None):
    def day(v):
        if not v:
            return {"open": "", "close": ""}
        o, c = v
        return {"open": o, "close": c}

    return [day(x) for x in (mon, tue, wed, thu, fri, sat, sun)]


# Curated from public pages (own WWW / Panorama / Maps scrapes / pkt / gleauty).
# source = free URL used for verification (audit trail in kontakt.enrichSource)
ENRICH = {
    "baltica-beauty-pro-katarzyna-grzybowska-gdansk": {
        "phone": "503 546 541",
        "email": "balticabeauty.salon@gmail.com",
        "website": "https://booksy.com/pl-pl/87617_baltica-beauty_medycyna-estetyczna_20383_gdansk",
        "hours": "Mo-Fr 10:00-19:00",
        "workingHours": week(
            ("10:00", "19:00"),
            ("10:00", "19:00"),
            ("10:00", "19:00"),
            ("10:00", "19:00"),
            ("10:00", "19:00"),
            None,
            None,
        ),
        "enrichSource": "pkt.pl / biznesfinder / revieweuro (public listings)",
    },
    "estetica-katarzyna-nowakowska-stargard": {
        "phone": "575 508 608",
        "email": "kontakt@gabinet-estetica.pl",
        "website": "https://gabinet-estetica.pl/",
        "hours": "Mo-Fr 10:00-18:00",
        "workingHours": week(
            ("10:00", "18:00"),
            ("10:00", "18:00"),
            ("10:00", "18:00"),
            ("10:00", "18:00"),
            ("10:00", "18:00"),
            None,
            None,
        ),
        "enrichSource": "gabinet-estetica.pl/kontakt",
    },
    "ma-gorzata-sniadek-fuda-a-salonik-urody-wroclaw": {
        "phone": "668 401 202",
        "email": "sniadekg@wp.pl",
        "website": "https://www.salonik-urody.pl/",
        "address": "ul. Edwarda Dembowskiego 53, 51-670 Wrocław",
        "hours": "Tu-Fr 10:00-18:00; Sa 10:00-14:00",
        "workingHours": week(
            None,
            ("10:00", "18:00"),
            ("10:00", "18:00"),
            ("10:00", "18:00"),
            ("10:00", "18:00"),
            ("10:00", "14:00"),
            None,
        ),
        "enrichSource": "salonik-urody.pl",
    },
    "patrycja-suwa-a-loft-83-autorska-pracownia-fryzj-bialogard": {
        # phone already in DB (+48888580413); keep, add Maps alt as note only via hours
        "hours": "Mo-Fr 09:00-17:00; Sa 08:00-17:00",
        "workingHours": week(
            ("09:00", "17:00"),
            ("09:00", "17:00"),
            ("09:00", "17:00"),
            ("09:00", "17:00"),
            ("09:00", "17:00"),
            ("08:00", "17:00"),
            None,
        ),
        "enrichSource": "Google Maps public hours (Loft'83 Białogard)",
    },
    "beauty-medical-marta-krol-jastrzebie-zdroj": {
        "phone": "696 499 441",
        "hours": "Mo 08:00-20:00; Tu 09:00-20:00; We 09:00-17:00; Th 09:00-21:00; Fr 09:00-20:00",
        "workingHours": week(
            ("08:00", "20:00"),
            ("09:00", "20:00"),
            ("09:00", "17:00"),
            ("09:00", "21:00"),
            ("09:00", "20:00"),
            None,
            None,
        ),
        "enrichSource": "public Maps listing / Estelvio atlas",
    },
    "centrum-podologiczne-katarzyna-banasiak-banach-legnica": {
        "phone": "519 381 104",
        "website": "http://www.zdrowe-nogi.pl/",
        "hours": "Mo-Fr 09:00-21:00; Sa 08:00-12:00",
        "workingHours": week(
            ("09:00", "21:00"),
            ("09:00", "21:00"),
            ("09:00", "21:00"),
            ("09:00", "21:00"),
            ("09:00", "21:00"),
            ("08:00", "12:00"),
            None,
        ),
        "enrichSource": "gleauty.com FB place page (public)",
    },
    "salon-fryzjerski-u-beaty-beata-maslorz-katowice": {
        "phone": "798 313 101",
        "hours": "Mo-Fr 09:00-17:00; Sa 08:00-14:00",
        "workingHours": week(
            ("09:00", "17:00"),
            ("09:00", "17:00"),
            ("09:00", "17:00"),
            ("09:00", "17:00"),
            ("09:00", "17:00"),
            ("08:00", "14:00"),
            None,
        ),
        "enrichSource": "Google Maps public listing (U Beaty Katowice)",
    },
    "aleksandra-kosmider-gabinet-kosmetologii-sublimi-wroclaw": {
        # full phone masked on Panorama — email only
        "email": "sublimi@wp.pl",
        "enrichSource": "panoramafirm.pl (email public)",
    },
    "gabinet-podologiczno-kosmetyczny-stopka-julita-m-gizycko": {
        "email": "julita1980r@wp.pl",
        "enrichSource": "biznesfinder.pl (email public)",
    },
}


def merge_kontakt(existing: dict, patch: dict) -> dict:
    out = dict(existing)
    for key in ("phone", "email", "website", "facebook", "instagram", "hours", "address", "enrichSource"):
        if key not in patch:
            continue
        val = patch[key]
        if not val:
            continue
        if key == "phone" and out.get("phone"):
            continue  # never overwrite existing phone
        if key in ("email", "website", "facebook", "instagram", "hours") and out.get(key):
            continue
        if key == "address" and out.get("address") and "DEMBOWSKIEGO" not in str(out.get("address", "")).upper():
            # only normalize known messy CEIDG address
            continue
        out[key] = val
    # Prefer booksy booking as bookingUrl only if still claim URL and we have booksy website
    return out


def main() -> None:
    con = sqlite3.connect(str(DB))
    con.row_factory = sqlite3.Row
    updated = 0
    skipped = 0
    for slug, patch in ENRICH.items():
        row = con.execute(
            "SELECT id, slug, kontakt, workingHours, bookingPhoneOnly, listingSource "
            "FROM Clinic WHERE slug = ?",
            (slug,),
        ).fetchone()
        if not row:
            print(f"MISS {slug}")
            skipped += 1
            continue
        try:
            kontakt = json.loads(row["kontakt"] or "{}")
        except json.JSONDecodeError:
            kontakt = {}
        if not isinstance(kontakt, dict):
            kontakt = {}

        # Freeze: istniejące / CEIDG / RODO — zero nadpisywania z zewnątrz
        if (
            (row["listingSource"] or "") == "ceidg"
            or kontakt.get("ceidgFrozen")
            or kontakt.get("rodoAnonymized")
            or kontakt.get("ceidgSync") == "never"
        ):
            print(f"SKIP frozen {slug}")
            skipped += 1
            continue

        before_phone = kontakt.get("phone")
        new_kontakt = merge_kontakt(kontakt, patch)
        after_phone = new_kontakt.get("phone")

        sets = ["kontakt = ?", "updatedAt = CURRENT_TIMESTAMP"]
        params: list = [json.dumps(new_kontakt, ensure_ascii=False)]

        if after_phone:
            sets.append("bookingPhoneOnly = 1")

        wh = patch.get("workingHours")
        if wh and not row["workingHours"]:
            sets.append("workingHours = ?")
            params.append(json.dumps(wh, ensure_ascii=False))

        params.append(slug)
        con.execute(f"UPDATE Clinic SET {', '.join(sets)} WHERE slug = ?", params)
        print(
            f"OK {slug}: phone {before_phone!r} -> {after_phone!r}; "
            f"email={new_kontakt.get('email')!r}; www={new_kontakt.get('website')!r}"
        )
        updated += 1

    con.commit()
    con.close()
    print(f"\nDone: updated={updated} skipped={skipped}")


if __name__ == "__main__":
    main()
