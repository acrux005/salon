# Etap 1 — eksport do informowania (art. 14)

Data eksportu (UTC): 2026-11-20T20:21:34.162507+00:00
Źródło DB: `/www/wwwroot/zabiegi.odart.pl/frontend/prisma/dev.db`

## Kryteria
- isPublished = 1
- CEIDG-ish (listingSource=ceidg lub ceidgId)
- ma e-mail lub telefon w `kontakt`
- wykluczone: RODO_SUPPRESS_* z skryptu importu
- wykluczone: claimed (jeśli wykryto w DB): 12

## Liczby
- rekordów po deduplikacji (NIP/ceidgId): **1868**
- z e-mailem: **1323** (w tym e-mail+telefon: 882)
- tylko telefon: **545**
- suppress ceidg/nip w skrypcie: 2 / 2

## Pliki
- `20261120-etap1-email-telefon.csv` — do wysyłki / mail-merge
- `20261120-etap1-email-telefon.jsonl` — log roboczy (status, sentAt, bounce)
- wzór: `../wzory/2026-11-20-art14-email.md`

## Zasady wysyłki
1. Najpierw rekordy z e-mailem (channel email / email+phone).
2. Tylko telefon — osobna decyzja (SMS/rozmowa); nie mieszać z masówką mailową.
3. Po wysyłce uzupełniać `status` = sent|bounce|replied|removed oraz `sentAt`.
4. Bez oferty handlowej w treści.

## Batch startowy
- `20261120-etap1-tylko-email.csv` — **tylko e-mail** (1323), do pierwszej wysyłki.
- Telefon-only (545) — później / osobna decyzja.
