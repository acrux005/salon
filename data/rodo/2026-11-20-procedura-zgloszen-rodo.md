# Procedura realizacji praw osób — katalog salon.odart.pl

**Wersja:** 2.0 (przyjęta)  
**Data:** 2026-11-20  
**Podstawa:** art. 12–22 RODO  
**Zasada:** łatwe wycofanie; bez zbędnych formalności; bez uzależniania od konta / zakupu.

Baza produkcyjna Clinic: `/www/wwwroot/zabiegi.odart.pl/frontend/prisma/dev.db`  
**Nie używać** `salon.odart.pl/prisma/dev.db` jako źródła prawdy.

---

## 1. Kanały przyjęcia

1. Formularz: `/portal/gabinet/{slug}/zglos`
2. E-mail: biuro@odart.pl
3. Telefon / inny kontakt — jeśli dotyczy danych w katalogu, **traktować jak zgłoszenie** (nie wymaga słowa „RODO”)

Wszystkie zgłoszenia z formularzy: `data/rodo/catalog-requests.jsonl`.  
Sprawy zamknięte: notatka `data/rodo/YYYY-MM-DD-slug.md`.

---

## 2. Rejestr wpływu i termin odpowiedzi

| Element | Zasada |
|---------|--------|
| Potwierdzenie wpływu | Dążyć do odpowiedzi / realizacji bez zbędnej zwłoki |
| Termin ustawowy | Co do zasady **1 miesiąc** (art. 12 ust. 3); możliwość przedłużenia o 2 mies. przy złożoności — poinformować o przedłużeniu |
| Sprawy typowe katalogowe | Cel operacyjny: **kilka dni roboczych** |
| Wpis do rejestru | Data wpływu, kanał, slug/NIP, typ żądania, termin, status, data zamknięcia |

---

## 3. Typy żądań (rozróżnienie)

| Typ | Art. | Typowe działanie |
|-----|------|------------------|
| Dostęp | 15 | Potwierdzenie, czy przetwarzamy; zakres danych katalogowych |
| Sprostowanie | 16 | Korekta nazwy, miasta, telefonu, opisu |
| Usunięcie | 17 | DELETE lub anonimizacja + suppress + 410/301 |
| Ograniczenie | 18 | Tymczasowe `isPublished=0` na czas wyjaśnienia |
| Sprzeciw | 21 | Co do zasady: wycofanie publikacji katalogowej (łatwa polityka dobrowolna) |
| Skarga / „nie wyrażałem zgody” | — | Wyjaśnić lit. f; **uwzględnić** żądanie usunięcia/sprzeciwu; nie spierać się o zgodę |

Przy sprzeciwie katalogowym dalsza publikacja wymagałaby szczególnie mocnego uzasadnienia — **przyjmujemy politykę łatwego wycofania**.

---

## 4. Weryfikacja tożsamości

- Proporcjonalna: e-mail z domeny firmy, oddzwonienie na publiczny telefon, dane pokrywające się z CEIDG, oświadczenie właściciela.
- Nie żądać nadmiarowych skanów dokumentów, jeśli ryzyko niskie i żądanie dotyczy wyłącznie usunięcia wizytówki katalogowej.
- Przy wątpliwości: ograniczyć publikację (art. 18) do czasu wyjaśnienia.

---

## 5. Kroki operacyjne — usunięcie / sprzeciw

1. Zidentyfikować Clinic w **produkcyjnej** DB.
2. Backup SQL → `/www/wwwroot/_backups/clinic-*-rodo-*.sql`
3. Usunąć lub zanonimizować zgodnie z żądaniem.
4. Dodać `ceidgId` + NIP do `RODO_SUPPRESS_*` w skrypcie importu.
5. Nginx: **410** przy pełnym usunięciu; **301** tylko gdy zostaje sensowny URL tej samej marki bez zbędnych danych osobowych.
6. Sprawdzić inne hosty (np. rafalkowalkowski.pl) — uniknąć 301 utrzymującego wynik w Google, jeśli ma być 410.
7. Wyszukiwarka wewnętrzna / cache / sitemap: upewnić się, że profil nie wraca.
8. Notatka w `data/rodo/`.
9. Krótka odpowiedź zgłaszającemu.

`410`/`301` to narzędzia techniczne — nie zastępują wykonania żądania, jeśli dane zostają w treści, slugach z nazwiskiem lub kopiach.

---

## 6. Kopie zapasowe i ponowne zastosowanie blokad

- Po odtworzeniu DB z backupu: **ponownie zastosować** listy suppress i sprawdzić, czy usunięte slugi nie wróciły jako opublikowane.
- Backupów RODO nie publikować; dostęp ograniczony.
- Retencja backupów: przegląd po 12 miesiącach (`2026-11-20-retencja-nieopublikowane.md`).

---

## 7. Rejestr sprzeciwów — własna retencja

Minimalny rejestr (notatki + jsonl + suppress):
- podstawa: art. 6 ust. 1 lit. c/f — wykazanie realizacji praw i zapobieganie ponownej publikacji,
- zakres: identyfikatory sprawy, data, slug, ceidgId/NIP, wynik — **bez** zbędnej treści korespondencji dłużej niż potrzeba,
- przegląd retencji rejestru: co 24 miesiące.

---

## 8. Czego nie robić

- Wymagać przejęcia profilu, konta lub zakupu usługi
- Przywracać profil z CEIDG po suppress
- Masowo wyłączać cały katalog w reakcji na pojedyncze zgłoszenie
- Ignorować zgłoszenie bez słowa „RODO”

---

## 9. Przykłady zrealizowane

- 2026-11-17 — ICEHAIR / Hanna Kovalova (anonimizacja + suppress + 301)
- 2026-11-20 — Studio Paznokci Jowita Ożdżońska (usunięcie + suppress + 410)
