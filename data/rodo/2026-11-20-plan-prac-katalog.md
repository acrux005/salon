# Plan utrzymania / naprawy katalogu CEIDG — salon.odart.pl

**Wersja:** 4.0 (przyjęta wraz z pakietem)  
**Data:** 2026-11-20  
**Źródło kierunku:** ocena prawna 20.11.2026

Terminy organizacyjne ≠ „okres tolerancji prawnej”.

---

## Stan (prod, 2026-11-20)

- 13 485 Clinic; ~13 326 CEIDG-ish; 8 761 opublikowanych CEIDG; ~4 565 nieopublikowanych CEIDG
- Google Places: 0; import: **wyłączony**
- Kanały opublikowanych CEIDG: e-mail∪telefon **1 871**; tylko adres **6 890**
- Tech wdrożone: klauzula art. 14, ukrycie ulicy na nieprzejętych, formularz + `catalog-requests.jsonl`, suppress przy sprawach
- Udokumentowane sprzeciwy: 2 (ICEHAIR, Ożdżońska)

---

## Przyjęte decyzje (nie „do rozważenia”)

| # | Decyzja | Dokument |
|---|---------|----------|
| 1 | Utrzymujemy portal; nie kasujemy całego katalogu | LIA |
| 2 | Model publiczny nieprzejęty = bez ulicy CEIDG | LIA + kod `publicCatalogAddress` |
| 3 | Brak zbiorczego art. 14(5)(b) | `art14-5b-decyzja` |
| 4 | Plan informowania etapami | `plan-informowania` |
| 5 | Nieopublikowane bez planu → usuwanie (90 dni max dla R1) | `retencja-nieopublikowane` |
| 6 | Łatwy opt-out; procedura art. 12 | `procedura-zgloszen-rodo` |
| 7 | Marketing ODART ≠ podstawa publikacji CEIDG | LIA §1 |

---

## Harmonogram

### Natychmiast (utrzymać)
- [x] Import wyłączony
- [x] Obsługa zgłoszeń + suppress
- [x] Dokumentacja w `data/rodo/`
- [x] Ukrycie ulicy + klauzula publiczna (zaktualizowana)
- [ ] Flagować / ograniczać potwierdzone adresy mieszkalne i zamknięte działalności (operacyjnie, na bieżąco)

### Do ~7 dni roboczych
- [x] Wzór wiadomości art. 14 (bez oferty handlowej) — `wzory/2026-11-20-art14-email.md`
- [x] Eksport listy etapu 1 — `informowanie/20261120-etap1-*.csv` (1868; e-mail 1323)
- [ ] Start wysyłki etapu 1 (najpierw tylko e-mail)
- [x] Katalog logów `data/rodo/informowanie/`

### Do 2026-12-20
- [ ] Decyzja go/no-go poczty (etap 2) z wyceną
- [ ] Oznaczenie R1 albo kasacja nieopublikowanych (R2)
- [ ] Ustalenie źródeł ~159 non-CEIDG

### Następnie
- [ ] Realizacja poczty lub wycofanie publikacji tam, gdzie nie da się obronić
- [ ] Wąskie 14(5)(b) tylko z checklistą
- [ ] Przegląd LIA ≤ 2026-05-20

---

## Świadomie nie robimy

- Masowy noindex całego katalogu „na zapas”
- Kolejna fala masowych zmian slugów bez GSC
- Zbiorczy wyjątek 14(5)(b)
- Traktowanie braku skarg jako dowodu zgodności
