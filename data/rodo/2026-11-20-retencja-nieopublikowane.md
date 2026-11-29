# Decyzja retencji — rekordy nieopublikowane (katalog CEIDG)

**Wersja:** 1.0 (przyjęta)  
**Data:** 2026-11-20  
**Skala (snapshot):** ~4 719 nieopublikowanych Clinic ogółem; w tym ~4 565 CEIDG-ish.

---

## 1. Problem

Rekordy niepubliczne nadal stanowią przetwarzanie danych. Brak decyzji o celu i retencji = podwyższone ryzyko (ocena prawna 20.11.2026).

---

## 2. Decyzja

| Kategoria | Cel dalszego przechowywania | Retencja | Działanie |
|-----------|------------------------------|----------|-----------|
| R1. Szkic do ewentualnej publikacji po weryfikacji | Ograniczony — tylko jeśli jest konkretny plan weryfikacji w ≤ 90 dni | max **90 dni** od przyjęcia tej decyzji albo od utworzenia (późniejsza data), potem usunąć lub opublikować w modelu S2 | Przegląd partiami |
| R2. Szkic bez planu publikacji / „zapas SEO” | **Brak** prawnie uzasadnionego celu | Usunąć | Kasacja / anonimizacja |
| R3. Suppress / ślad po sprzeciwie (ceidgId, NIP, slug) | Zapobieganie ponownej publikacji | Do ustania potrzeby (min. 3 lata, potem przegląd) | Trzymać w listach suppress + notatkach, **nie** jako publiczny profil |
| R4. Backup SQL po usunięciu RODO | Dochodzenie / odtworzenie awaryjne | Ograniczony dostęp; przegląd po 12 miesiącach | `/www/wwwroot/_backups/` |

**Domyślna reguła od 2026-11-20:** nieopublikowany CEIDG bez oznaczonego planu weryfikacji (R1) traktować jak R2 — **do usunięcia**, nie „trzymać na zapas”.

---

## 3. Harmonogram

1. Do **2026-12-20:** oznaczyć wyjątki R1 (lista ID) albo zacząć kasację R2.
2. Import pozostaje wyłączony — nie tworzyć nowych szkiców CEIDG.
3. Po kasacji: nie przywracać z kopii salon `prisma/dev.db` (nieprodukcyjna).

---

## 4. Podstawa

Art. 5 ust. 1 lit. b–e RODO (celowość, minimalizacja, prawidłowość, ograniczenie przechowywania) + lit. f tylko tam, gdzie cel katalogowy jest realny.
