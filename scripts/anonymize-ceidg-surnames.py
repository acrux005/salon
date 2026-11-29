#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Usuwa imiona/nazwiska z publicznych profili CEIDG (salon.odart.pl).

- name / description / slug bez pary imię+nazwisko (oraz nazwisko+imię)
- previousSlug + originalName w kontakt (wewnętrznie)
- mapa 301: data/clinic-slug-redirects.json
- pomija: rodoAnonymized, claimed (ClinicAccount), PROTECTED_SLUGS
- ponownie przetwarza surnameStripped, jeśli nadal widać osobę

Usage:
  python3 scripts/anonymize-ceidg-surnames.py --dry-run
  python3 scripts/anonymize-ceidg-surnames.py --apply
"""
from __future__ import annotations

import argparse
import json
import re
import secrets
import sqlite3
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

DB = "/www/wwwroot/zabiegi.odart.pl/frontend/prisma/dev.db"
REDIRECTS = Path("/www/wwwroot/salon.odart.pl/data/clinic-slug-redirects.json")
BACKUP_DIR = Path("/www/wwwroot/_backups")

PROTECTED_SLUGS = {
    "beauty-room", "czar-centrum-mocy", "fryzje-kolobrzeg",
    "gabinet-a", "gabinet-b", "gabinet-c", "gabinet-d", "gabinet-f", "gabinet-g",
    "masaze-kolobrzeg", "odkryj-blask", "beauty-kolobrzeg",
    "strona-kosmetyczki", "salon", "salon-demo", "icehair-gdansk",
}

FIRST = {
    "anna", "agnieszka", "aleksandra", "alicja", "alina", "alona", "aneta", "anita", "agata",
    "angelika", "anastazja", "barbara", "beata", "bogumila", "boguslawa", "bozena", "celina",
    "dagmara", "danuta", "daria", "diana", "dominika", "dorota", "edyta", "elzbieta", "emilia",
    "ewa", "ewelina", "gabriela", "genowefa", "grazyna", "halina", "hanna", "helena", "henryka",
    "ilona", "iryna", "iwona", "izabela", "jadwiga", "joanna", "jolanta", "jowita", "justyna",
    "kamil", "kamila", "karina", "karolina", "katarzyna", "kinga", "klaudia", "krystyna",
    "liubov", "liudmyla", "lucyna", "magdalena", "maiia", "malgorzata", "malwina", "marlena",
    "marta", "martyna", "marzena", "milena", "monika", "natalia", "nataliia", "nikola", "oksana",
    "olena", "olga", "patrycja", "paulina", "renata", "sabina", "sandra", "svitlana", "sylwia",
    "teodozja", "teresa", "tetiana", "urszula", "viktoria", "viktoriia", "viktoriya", "weronika",
    "wioletta", "yulia", "yuliia", "zaneta", "zuzanna",
    "adam", "aleksander", "andrzej", "artur", "bartosz", "dawid", "dariusz", "edward", "grzegorz",
    "jakub", "jan", "janusz", "jerzy", "kacper", "krzysztof", "lukasz", "maciej", "marek",
    "mariusz", "marcin", "michal", "pawel", "piotr", "przemyslaw", "rafal", "robert", "sebastian",
    "slawomir", "tomasz", "wojciech", "zbigniew", "roman", "oleksandr", "oleh", "serhii", "andrii",
    "dmytro", "ivan", "maryna", "ksenia", "yevhen", "kostiantyn",
}

STOP = {
    "salon", "fryzjer", "kosmetyka", "beauty", "studio", "gabinet", "spa", "nails", "nail", "bar",
    "room", "centrum", "firma", "uslugi", "makeup", "make", "permanentny", "manicure", "pedicure",
    "barber", "barbershop", "instytut", "klinika", "laser", "by", "and", "the", "of", "urody",
    "kosmetyczny", "kosmetyczna", "kosmetyczne", "fryzjerski", "fryzjerska", "fryzjerskie",
    "stylizacji", "paznokci", "estetica", "atelier", "hair", "lashes", "lash", "brow", "brows",
    "med", "clinic", "house", "kacik", "zaklad", "pracownia", "usluga", "uslugi",
}


def fold(s: str) -> str:
    s = (s or "").lower().replace("ł", "l").replace("Ł", "l")
    s = unicodedata.normalize("NFKD", s)
    return "".join(c for c in s if not unicodedata.combining(c))


def fold_tok(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", fold(s))


def slugify(name: str) -> str:
    s = fold(name)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:48].strip("-")
    return s or "salon-beauty"


def is_surname_token(tok: str) -> bool:
    """Token wygląda na nazwisko (nie imię, nie stop-słowo marki)."""
    a = fold_tok(tok)
    if not a or len(a) < 3:
        return False
    a0 = (a.split("-") or [""])[0]
    if a in FIRST or a0 in FIRST:
        return False
    if a in STOP or a0 in STOP:
        return False
    return True


def looks_like_polish_surname(tok: str) -> bool:
    """Heurystyka końcówek — ogranicza fałszywe 'nazwisko+imię' na słowach marki."""
    a = fold_tok(tok)
    if not is_surname_token(tok) or len(a) < 4:
        return False
    return bool(
        re.search(
            r"(ski|ska|cki|cka|dzki|dzka|czyk|czak|owicz|ewicz|ewski|ewska|ak|ek|uk|yk|ycz|iec|ec|ic)$",
            a,
        )
    )


def strip_person_pairs(raw: str) -> str:
    tokens = [t for t in re.split(r"\s+", (raw or "").strip()) if t]
    keep: list[str] = []
    i = 0
    while i < len(tokens):
        a_raw = tokens[i]
        b_raw = tokens[i + 1] if i + 1 < len(tokens) else ""
        a = fold_tok(a_raw)
        b = fold_tok(b_raw) if b_raw else ""
        b0 = (b.split("-") or [""])[0]
        a0 = (a.split("-") or [""])[0]

        # Imię Nazwisko / Imię Nazwisko-Nazwisko
        if (
            a in FIRST
            and b
            and len(b) >= 3
            and b0 not in FIRST
            and b not in STOP
            and b0 not in STOP
        ):
            i += 2
            continue

        # Nazwisko Imię (CEIDG ALL CAPS: STELMASZUK DANUTA) — tylko gdy 1. wygląda na nazwisko
        if b in FIRST and looks_like_polish_surname(a_raw):
            i += 2
            continue

        # Nazwisko X. / Nazwisko X (inicjał)
        if (
            looks_like_polish_surname(a_raw)
            and b_raw
            and re.fullmatch(r"[A-Za-zÀ-ž]\.?", b_raw)
        ):
            i += 2
            continue

        keep.append(a_raw)
        i += 1

    while keep and fold_tok(keep[-1]) in {"by", "and", "of", "the", "i"}:
        keep.pop()
    out = " ".join(keep)
    out = re.sub(r"\s+", " ", out).strip(" ,.-–—/\"'«»")
    return out


def name_or_slug_has_person(name: str, slug: str) -> bool:
    stripped = strip_person_pairs(name)
    if stripped != (name or "").strip():
        return True
    parts = (slug or "").split("-")
    for i, p in enumerate(parts):
        nxt = parts[i + 1] if i + 1 < len(parts) else ""
        if not nxt:
            continue
        if p in FIRST and looks_like_polish_surname(nxt):
            return True
        if nxt in FIRST and looks_like_polish_surname(p):
            return True
    return False


def strip_slug_person(slug: str, city_slug: str = "") -> str:
    """Usuwa imię-nazwisko / nazwisko-imię ze sluga; nie zjada tokenu miasta na końcu."""
    parts = [p for p in (slug or "").split("-") if p]
    city = fold_tok(city_slug.replace("-", "")) if city_slug else ""
    city_parts = [p for p in (city_slug or "").split("-") if p]
    peeled: list[str] = []
    if city_parts and len(parts) >= len(city_parts):
        if parts[-len(city_parts) :] == city_parts:
            peeled = parts[-len(city_parts) :]
            parts = parts[: -len(city_parts)]
        elif city and fold_tok(parts[-1]) == fold_tok(city_parts[-1]):
            peeled = [parts[-1]]
            parts = parts[:-1]

    keep: list[str] = []
    i = 0
    while i < len(parts):
        p = parts[i]
        nxt = parts[i + 1] if i + 1 < len(parts) else ""
        # imię-nazwisko (nie traktuj krótkich tokenów / stop jako nazwiska)
        if (
            p in FIRST
            and nxt
            and len(nxt) >= 3
            and nxt not in FIRST
            and nxt not in STOP
            and looks_like_polish_surname(nxt)
        ):
            i += 2
            continue
        # nazwisko-imię
        if nxt in FIRST and looks_like_polish_surname(p):
            i += 2
            continue
        keep.append(p)
        i += 1
    out = "-".join(keep + peeled).strip("-")
    return out or "salon-beauty"


def unique_slug(
    conn: sqlite3.Connection,
    base: str,
    exclude_id: str,
    reserved: set[str],
) -> str:
    slug = base[:60].strip("-") or "salon-beauty"
    n = 2
    while True:
        row = conn.execute("SELECT id FROM Clinic WHERE slug=?", (slug,)).fetchone()
        taken_db = bool(row and row["id"] != exclude_id)
        if not taken_db and slug not in reserved:
            reserved.add(slug)
            return slug
        slug = f"{base[:50]}-{n}"
        n += 1
        if n > 200:
            slug = f"{base[:40]}-{secrets.token_hex(3)}"
            reserved.add(slug)
            return slug


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default=DB)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--limit", type=int, default=0)
    args = ap.parse_args()
    if not args.dry_run and not args.apply:
        raise SystemExit("Podaj --dry-run albo --apply")

    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    conn = sqlite3.connect(args.db)
    conn.row_factory = sqlite3.Row

    claimed = {r[0] for r in conn.execute("SELECT clinicId FROM ClinicAccount")}

    rows = conn.execute(
        """
        SELECT id, slug, name, city, description, kontakt, listingSource, isPublished, ceidgId
        FROM Clinic
        WHERE listingSource = 'ceidg' AND isPublished = 1
        """
    ).fetchall()

    redirects: dict[str, str] = {}
    if REDIRECTS.exists():
        try:
            redirects = json.loads(REDIRECTS.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            redirects = {}

    touched = skipped = reprocess = 0
    samples: list[tuple[str, str, str, str]] = []
    backup_rows: list[dict] = []
    reserved_slugs = {str(x[0]) for x in conn.execute("SELECT slug FROM Clinic")}

    for r in rows:
        if r["id"] in claimed:
            skipped += 1
            continue
        if r["slug"] in PROTECTED_SLUGS:
            skipped += 1
            continue
        try:
            k = json.loads(r["kontakt"] or "{}")
        except json.JSONDecodeError:
            k = {}
        if not isinstance(k, dict):
            k = {}
        # Pełna anonimizacja RODO (np. ICEHAIR) — nie ruszaj
        if k.get("rodoAnonymized"):
            skipped += 1
            continue

        old_name = r["name"] or ""
        old_slug = r["slug"] or ""
        if not name_or_slug_has_person(old_name, old_slug):
            skipped += 1
            continue

        if k.get("surnameStripped"):
            reprocess += 1

        new_name = strip_person_pairs(old_name)
        if len(new_name) < 3:
            city = (r["city"] or "Polska").strip()
            new_name = f"Salon beauty — {city}"

        city_slug = fold(r["city"] or "pl").replace(" ", "-")[:20] or "pl"
        base = slugify(new_name)
        if city_slug and not base.endswith(city_slug):
            base = f"{base}-{city_slug}"
        base = strip_slug_person(base, city_slug=city_slug)
        # dodatkowo oczyść stary slug z osób, zachowując miasto
        alt = strip_slug_person(old_slug, city_slug=city_slug)
        if len(alt) >= len(base) and alt != old_slug:
            # preferuj bazę z nowej nazwy, ale jeśli nowa nazwa słaba — użyj oczyszczonego starego
            if new_name.startswith("Salon beauty"):
                base = alt
        reserved_slugs.discard(old_slug)
        new_slug = unique_slug(conn, base, r["id"], reserved_slugs)

        # bez zmiany nazwy i sluga — nic do zapisu
        if new_name == old_name and new_slug == old_slug:
            skipped += 1
            continue

        desc = r["description"] or ""
        if old_name and old_name in desc:
            desc = desc.replace(old_name, new_name)
        else:
            desc = (
                f"{new_name} — salon / gabinet beauty w {r['city']}. "
                "Informacje na podstawie publicznych danych CEIDG. "
                "Profil niepotwierdzony — właściciel może go przejąć w Salon Odart."
            )

        k["originalName"] = k.get("originalName") or old_name
        prev = k.get("previousSlugs")
        if not isinstance(prev, list):
            prev = []
        if old_slug not in prev:
            prev.append(old_slug)
        k["previousSlugs"] = prev
        k["previousSlug"] = old_slug
        k["surnameStripped"] = True
        k["surnameStrippedAt"] = now
        k["surnameStripPass"] = "v2-surname-first"
        k["ceidgFrozen"] = True
        k["ceidgSync"] = "never"

        touched += 1
        if len(samples) < 20:
            samples.append((old_slug, new_slug, old_name, new_name))

        backup_rows.append(
            {
                "id": r["id"],
                "slug": old_slug,
                "name": old_name,
                "description": r["description"],
                "kontakt": r["kontakt"],
            }
        )

        if args.apply:
            conn.execute(
                """
                UPDATE Clinic
                SET name = ?, slug = ?, description = ?, kontakt = ?, updatedAt = ?
                WHERE id = ?
                """,
                (
                    new_name,
                    new_slug,
                    desc,
                    json.dumps(k, ensure_ascii=False),
                    now,
                    r["id"],
                ),
            )
            if old_slug != new_slug:
                redirects[old_slug] = new_slug

        if args.limit and touched >= args.limit:
            break

    if args.apply:
        BACKUP_DIR.mkdir(parents=True, exist_ok=True)
        stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        bak = BACKUP_DIR / f"clinic-surname-strip-v2-{stamp}.jsonl"
        with bak.open("w", encoding="utf-8") as f:
            for row in backup_rows:
                f.write(json.dumps(row, ensure_ascii=False) + "\n")
        REDIRECTS.parent.mkdir(parents=True, exist_ok=True)
        REDIRECTS.write_text(
            json.dumps(redirects, ensure_ascii=False, indent=0, sort_keys=True),
            encoding="utf-8",
        )
        conn.commit()
        print(f"backup={bak} redirects={len(redirects)} -> {REDIRECTS}", flush=True)

    print(
        f"touched={touched} skipped={skipped} reprocess_marked={reprocess} dry_run={args.dry_run}",
        flush=True,
    )
    for a, b, c, d in samples:
        print(f"  {a} -> {b}", flush=True)
        print(f"    {c!r} -> {d!r}", flush=True)


if __name__ == "__main__":
    main()
