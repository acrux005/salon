#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Oznacz wszystkie istniejące Clinic z listingSource=ceidg jako zamrożone (zero syncu).

Nie zmienia name/slug/opisu — tylko kontakt JSON: ceidgFrozen, ceidgSync=never.
"""
from __future__ import annotations

import argparse
import json
import sqlite3
from datetime import datetime, timezone

DB = "/www/wwwroot/zabiegi.odart.pl/frontend/prisma/dev.db"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default=DB)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    con = sqlite3.connect(args.db)
    con.row_factory = sqlite3.Row
    rows = con.execute(
        """
        SELECT id, slug, listingSource, ceidgId, kontakt
        FROM Clinic
        WHERE listingSource = 'ceidg' OR ceidgId IS NOT NULL AND ceidgId != ''
        """
    ).fetchall()

    updated = already = 0
    for r in rows:
        try:
            k = json.loads(r["kontakt"] or "{}")
        except json.JSONDecodeError:
            k = {}
        if not isinstance(k, dict):
            k = {}
        if k.get("ceidgFrozen") and k.get("ceidgSync") == "never":
            already += 1
            continue
        k["ceidgFrozen"] = True
        k["ceidgFrozenAt"] = k.get("ceidgFrozenAt") or now
        k["ceidgSync"] = "never"
        if args.dry_run:
            updated += 1
            continue
        con.execute(
            "UPDATE Clinic SET kontakt = ? WHERE id = ?",
            (json.dumps(k, ensure_ascii=False), r["id"]),
        )
        updated += 1

    if not args.dry_run:
        con.commit()
    con.close()
    print(
        f"freeze ceidg clinics: updated={updated} already={already} "
        f"total={len(rows)} dry_run={args.dry_run}",
        flush=True,
    )


if __name__ == "__main__":
    main()
