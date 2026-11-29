# Ocena prawnie uzasadnionego interesu (LIA) — katalog gabinetów salon.odart.pl

**Wersja:** 1.0 (przyjęta)  
**Data:** 2026-11-20  
**Podstawa prawna przetwarzania:** art. 6 ust. 1 lit. f RODO  
**Osobno:** obowiązek informacyjny art. 14 — ten dokument go **nie zastępuje** (patrz plan informowania + decyzja 14(5)(b)).

Odniesienia: EROD Guidelines 1/2024 v2.0 (10.11.2026); TSUE C‑621/22; TSUE C‑394/23 Mousse; ocena prawna 20.11.2026.

---

## 1. Operacja przetwarzania

| Element | Opis |
|---------|------|
| Administrator | ODART Rafał Kowalkowski |
| Serwis | salon.odart.pl — katalog gabinetów beauty |
| Źródło dominujące | CEIDG (~98,8% bazy; snapshot: 13 326 / 13 485) |
| Inne źródła | ~159 rekordów bez CEIDG — do ustalenia i osobnej oceny |
| Google Places | 0 |
| Osoby | Przedsiębiorcy JDG / podmioty prowadzące gabinety (dane mogą identyfikować osobę fizyczną) |

### Cele — rozdzielone

| Cel | Czy lit. f dla publikacji CEIDG? | Uwagi |
|-----|----------------------------------|-------|
| A. Katalog dla klientów: znalezienie gabinetu w mieście, kontakt, podstawowe info | **Tak — cel główny** | |
| B. Umożliwienie właścicielowi korekty / usunięcia / przejęcia profilu | **Tak — cel powiązany** | |
| C. SEO / ruch organiczny jako skutek uboczny katalogu | Nie jako samodzielny cel | Nie uzasadnia nadmiaru danych |
| D. Sprzedaż stron WWW / usług ODART do właścicieli profili | **Nie** | Wymaga odrębnej podstawy (np. zgoda / soft opt-in); komunikacja RODO ≠ oferta handlowa |

---

## 2. Test trójetapowy (EROD)

### 2.1. Interes prawnie uzasadniony

Tak: prowadzenie katalogu usług lokalnych ułatwiających klientom dostęp do informacji o publicznie działających gabinetach beauty. Interes komercyjny katalogu jest dopuszczalny do rozważenia (C‑621/22), ale **nie** jest automatyczną przewagą.

### 2.2. Konieczność (per pole)

| Dane | Publikacja na profilu nieprzejętym | Przechowywanie wewnętrzne | Ocena |
|------|-----------------------------------|---------------------------|-------|
| Nazwa handlowa / firma | Tak | Tak | **Konieczne** do identyfikacji gabinetu |
| Miejscowość | Tak | Tak | **Konieczne** do wyszukiwania lokalnego |
| Pełny adres uliczny z CEIDG | **Nie** (od 2026-11-20) | Tak (w `kontakt` / polach źródłowych) | Publiczne ujawnienie **niekonieczne** bez potwierdzenia, że to adres gabinetu przyjmującego klientów; ryzyko adresu mieszkalnego/korespondencyjnego |
| Pełny adres po przejęciu / potwierdzeniu | Tak | Tak | **Możliwe** — funkcja adresu potwierdzona przez właściciela |
| Telefon publiczny | Tak, jeśli w danych | Tak | **Możliwe**, jeśli wygląda na kontakt biznesowy; korekta/usunięcie na żądanie |
| E-mail | Tak, jeśli w danych | Tak | j.w. |
| WWW | Tak, jeśli w danych | Tak | Niskie ryzyko |
| NIP / ceidgId | **Nie publicznie** (identyfikatory wewnętrzne / suppress) | Tak | Przydatne do deduplikacji i blokad; brak konieczności publicznej ekspozycji |
| Kategorie z PKD → zabiegi | Ostrożnie / ograniczanie | Tak | Ryzyko nieprawdziwego przypisania — nie traktować PKD jako pewnej oferty |
| Opinie / zdjęcia z serwisów 3. | Nie | Nie | Poza zakresem |

**Wniosek konieczności:** cel katalogu osiąga się przy **nazwa + miasto (+ opcjonalny kontakt publiczny)**. Pełny adres uliczny z rejestru nie jest niezbędny na profilu nieprzejętym.

### 2.3. Bilans interesów

**Na korzyść administratora / użytkowników katalogu:** użyteczność lokalnego katalogu; dane częściowo już jawne w CEIDG; opt-out; klauzula publiczna; ograniczenie ulicy.

**Na korzyść osoby:** nieświadomość obecności w katalogu; indeksacja; ryzyko adresu prywatnego; błędne kategorie; pozorne „partnerstwo”; trudność sprzeciwu bez wiedzy.

**Środki równoważące (wdrożone / przyjęte):**
1. Ukrycie ulicy na nieprzejętych.
2. Banner „profil niepotwierdzony” + link art. 14 + formularz usunięcia.
3. Import nowych CEIDG wyłączony.
4. Suppress po sprzeciwie; notatki w `data/rodo/`.
5. Plan indywidualnego informowania (osobny dokument) — bez twierdzenia, że „brak e-maila = niemożliwość”.
6. Zakaz wiązania usunięcia z zakupem / kontem.
7. Cel D (sprzedaż ODART) wyłączony z tej LIA.

**Formułarz sprzeciwu nie zastępuje konieczności** (C‑394/23 Mousse) — dlatego zakres publikacji został zawężony, a nie tylko „da się usunąć”.

---

## 3. Segmenty i decyzje końcowe

| Segment | Publikacja | Zakres publiczny | Działanie |
|---------|------------|------------------|-----------|
| S1. Profil przejęty / potwierdzony przez właściciela | Tak | Pełne dane podane/potwierdzone przez właściciela | Standard partnera |
| S2. Nieprzejęty, wygląda na działający gabinet, brak sygnału zamknięcia | Tak (warunkowo) | Nazwa, miasto, kontakt publiczny jeśli jest; **bez ulicy CEIDG** | Utrzymać + informowanie wg planu |
| S3. Podejrzenie adresu wyłącznie mieszkalnego / korespondencyjnego (po weryfikacji) | Nie lub tylko miasto | Bez ulicy; rozważyć niepublikowanie | Ograniczyć / wycofać po flagowaniu |
| S4. Zawieszona / wykreślona działalność (potwierdzone) | Nie | — | Niepublikować / usunąć |
| S5. Błędne przypisanie / nie ten biznes | Nie | — | Korekta lub usunięcie |
| S6. Po sprzeciwie / żądaniu usunięcia | Nie | Suppress ceidgId + NIP | 410 lub 301 wg procedury |
| S7. Rekord nieopublikowany (szkic) | Nie | Tylko przechowywanie wewnętrzne | Retencja: osobna decyzja |

**Decyzja:** nie zapewnia się, że wszystkie ~8 761 publicznych wizytówek CEIDG są legalne „bez zmian”. Utrzymanie dotyczy modelu **S2 zawężonego** + S1; segmenty S3–S6 wymagają aktywnego ograniczania.

---

## 4. Aktualność danych

| Środowisko | Stan |
|------------|------|
| Import nowych | **Wyłączony** |
| Istniejące rekordy | Wymagają kontroli aktualności (status CEIDG / zgłoszenia / okresowy przegląd) |
| Freeze importu | **Nie** zastępuje aktualizacji istniejących |

**Decyzja:** do czasu uruchomienia kontroli statusu działalności, przy potwierdzonym zamknięciu — niepublikowanie; przy braku pewności — utrzymanie S2 tylko z minimalnym zakresem (bez ulicy).

---

## 5. Scenariusze skutków (uwzględnione)

1. Klient przychodzi pod adres mieszkania → **mitygacja:** brak ulicy na nieprzejętych.
2. Błędne zabiegi z PKD → nie prezentować PKD jako pewnego cennika; korekta na żądanie.
3. Pozorne partnerstwo → banner niepotwierdzony + brak rezerwacji ODART.
4. Utrwalenie w Google → po usunięciu: 410/suppress; świadomość opóźnień indeksów.
5. Skarga UODO → dokumentacja LIA + plan informowania + rejestr zgłoszeń.

---

## 6. Werdykt LIA

**Dla modelu docelowego (S1 + S2 zawężony + opt-out + plan art. 14):** interes administratora może przeważać przy zachowaniu środków z §2.3.

**Dla modelu „pełny adres CEIDG + brak informacji + brak segmentacji”:** interes **nie** przeważa — model odrzucony.

**Następny krok obowiązkowy poza LIA:** wykonanie art. 14 zgodnie z `2026-11-20-plan-informowania.md` (bez zbiorczego 14(5)(b)).

---

## 7. Przegląd

Przegląd LIA: po realizacji etapu 1 planu informowania albo nie później niż **2026-05-20**, albo wcześniej przy istotnej zmianie zakresu / skali / skarg.
