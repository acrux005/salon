# Plan indywidualnego informowania (art. 14 RODO) — katalog salon.odart.pl

**Wersja:** 1.0 (przyjęta)  
**Data:** 2026-11-20  
**Zasada:** informujemy; nie zastępujemy art. 14 samą klauzulą publiczną; nie stosujemy zbiorczego 14(5)(b).

Publiczna klauzula: https://salon.odart.pl/zrodlo-i-przetwarzanie-danych  
Treść komunikacji RODO: **bez oferty handlowej** stron WWW / pakietów ODART.

---

## 1. Cel komunikatu (minimum art. 14)

Każda wiadomość / list zawiera w zwięzłej formie:
- tożsamość i dane kontaktowe administratora,
- cele i podstawę (art. 6 ust. 1 lit. f),
- kategorie danych i źródło (CEIDG / inne),
- odbiorców (publikacja w serwisie, wyszukiwarki, hosting),
- okres przechowywania (zarys),
- prawa (dostęp, sprostowanie, usunięcie, sprzeciw, skarga do UODO),
- link do klauzuli + bezpośredni sposób usunięcia / korekty (URL profilu / e-mail biuro@odart.pl),
- informację, że profil jest niepotwierdzony i że ulica z rejestru nie jest publikowana.

Wzór tekstu: **przyjęty** — `data/rodo/wzory/2026-11-20-art14-email.md` (+ `.txt` do wklejenia).

---

## 2. Etapy

### Etap 0 — natychmiast (wdrożone / utrzymywane)
- Klauzula publiczna art. 14
- Ukrycie ulicy na nieprzejętych
- Formularz zgłoszeń + e-mail
- Import CEIDG wyłączony
- Rejestr `catalog-requests.jsonl`

### Etap 1 — e-mail / telefon (priorytet)
Eksport 2026-11-20: `informowanie/20261120-etap1-README.md`
- łącznie **1868** (po deduplikacji; bez suppress i 12 kont ClinicAccount)
- z e-mailem: **1323** → plik `20261120-etap1-tylko-email.csv` (**batch startowy**)
- tylko telefon: **545** → osobna decyzja (nie w pierwszej masówce)

1. [x] Wyeksportować listę unikalnych NIP/ceidgId z kontaktami (produkcyjna DB).
2. [x] Odfiltrować: suppress RODO, konta przejęte (ClinicAccount).
3. [ ] Wysyłka e-mail (batch `tylko-email`); telefon później.
4. [ ] Log doręczeń w jsonl (`status`, `sentAt`, `bounce`).
5. **Termin startu wysyłki:** do początku grudnia 2026 (wzór gotowy).
6. Odpowiedzi traktować jak zgłoszenia wg procedury.

### Etap 2 — poczta (grupa „tylko adres”, ~6 890)
1. Próba klasyfikacji jakości adresu (kompletność, status CEIDG).
2. Wycena: koszt listu, obsługa zwrotów, czas.
3. Decyzja go/no-go **pisemna** w notatce `data/rodo/`:
   - jeśli go → wysyłka partiami + log zwrotów,
   - jeśli no-go dla podgrupy → albo **wycofanie publikacji**, albo wąski 14(5)(b) tylko dla udokumentowanej niemożności (patrz decyzja 14(5)(b)).
4. Nie wolno uznać całego etapu 2 za „wyjątek” bez wyceny i porównania skutków braku informacji.

### Etap 3 — nieopublikowane
- Nie startować masowego informowania szkiców, jeśli są kasowane / wygaszane wg decyzji retencji.
- Jeśli szkic ma być utrzymany długotrwale → osobna ocena art. 14 dla przechowywania.

---

## 3. Wykazywanie wykonania

Dla każdej wysyłki / partii:
- plik logu (csv/jsonl) w `data/rodo/informowanie/`,
- kopia wzoru wiadomości,
- data, liczba adresatów, bounce/zwroty,
- link do suppressów wynikających z odpowiedzi.

---

## 4. Czego nie robić

- Masówka „bo trzeba” bez wzoru i logów
- Mieszanie treści RODO z ofertą sprzedaży strony
- Powoływanie się na 14(5)(b) dla całej bazy
- Uzależnianie usunięcia od przejęcia profilu

---

## 5. Odpowiedzialność

Wykonanie: administrator / osoba przez niego wyznaczona.  
Przegląd postępu: co 14 dni do zakończenia etapu 1; potem wg etapu 2.
