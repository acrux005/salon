# Fakty do segmentacji (prod snapshot 2026-11-20)

DB produkcyjna: `/www/wwwroot/zabiegi.odart.pl/frontend/prisma/dev.db`  
Kontakt w JSON polu `kontakt` (email / phone / address).

## Skala

| Metryka | Wartość |
|---------|---------|
| Clinic łącznie | 13 485 |
| CEIDG-ish (`listingSource=ceidg` lub `ceidgId`) | 13 326 |
| Inne źródła | ~159 (w tym nieliczne opublikowane) — **do ustalenia** |
| Opublikowane | 8 766 |
| Opublikowane CEIDG | 8 761 |
| Nieopublikowane | 4 719 |

## Kanały (opublikowane CEIDG)

| Kanał | Liczba |
|-------|--------|
| z e-mailem | 1 325 |
| z telefonem | 1 430 |
| e-mail ∪ telefon | **1 871** |
| tylko adres (bez e-mail/telefon) | **6 890** |

Uwaga: aktualny skrypt importu nie dokłada e-mail/telefon z API — istniejące kontakty = wcześniejsze wzbogacenie.

## Adresy

- Auto-klasyfikacja „mieszkanie” po słowach kluczowych: **0** pewnych trafień
- Wiele adresów z `lok. N` — w PL często lokal użytkowy; **nie** = automatycznie mieszkanie
- Funkcja adresu: weryfikacja statusem CEIDG / oświadczeniem / przejęciem — nie samym regexem
- **Publikacja:** od 2026-11-20 ulica ukryta na nieprzejętych (tylko miasto)

## Sprzeciwy udokumentowane

2: ICEHAIR 2026-11-17; Ożdżońska 2026-11-20
