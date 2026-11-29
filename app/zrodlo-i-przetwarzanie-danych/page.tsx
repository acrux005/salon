import type { Metadata } from "next";
import Link from "next/link";
import { HeaderPortal } from "@/components/portal/HeaderPortal";
import { FooterPortal } from "@/components/portal/FooterPortal";
import {
  CATALOG_ADMIN_ADDRESS,
  CATALOG_ADMIN_EMAIL,
  CATALOG_ADMIN_NAME,
  CATALOG_ADMIN_NIP,
  CATALOG_ADMIN_PHONE,
} from "@/lib/catalogListing";

export const metadata: Metadata = {
  title: "Źródło i przetwarzanie danych — katalog gabinetów",
  description:
    "Klauzula informacyjna art. 14 RODO: dane gabinetów w katalogu salon.odart.pl (głównie CEIDG i inne źródła publiczne).",
  alternates: { canonical: "https://salon.odart.pl/zrodlo-i-przetwarzanie-danych" },
};

export default function CatalogRodoPage() {
  return (
    <>
      <HeaderPortal />
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="font-[var(--font-sans)] text-3xl font-semibold text-[#1F1A1C]">
          Źródło i przetwarzanie danych
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-[#4a3f42]">
          Niniejsza klauzula dotyczy danych gabinetów w katalogu{" "}
          <strong>salon.odart.pl</strong> — zarówno danych <strong>publikowanych</strong>, jak i{" "}
          <strong>przechowywanych</strong> w związku z katalogiem (w tym profili nieprzejętych /
          szkiców). Uzupełnia{" "}
          <Link href="/polityka-prywatnosci" className="text-pink-600 hover:underline">
            Politykę prywatności
          </Link>{" "}
          (która dotyczy głównie użytkowników, zapytań i rezerwacji).
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[#1F1A1C]">1. Administrator</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4a3f42]">
          Administratorem danych jest <strong>{CATALOG_ADMIN_NAME}</strong>, {CATALOG_ADMIN_ADDRESS},
          NIP: {CATALOG_ADMIN_NIP}. Kontakt w sprawach danych: {CATALOG_ADMIN_EMAIL}, tel.{" "}
          {CATALOG_ADMIN_PHONE}.
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[#1F1A1C]">2. Jakie dane przetwarzamy</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4a3f42]">
          Możemy przetwarzać: nazwę gabinetu / firmy, miejscowość, publiczny telefon i e-mail,
          adres WWW, kategorie usług, identyfikatory wewnętrzne (m.in. NIP, identyfikator CEIDG —
          zwykle <strong>bez publikacji</strong> identyfikatorów), oraz adres z rejestru
          przechowywany w systemie. Przy JDG część tych informacji może stanowić dane osobowe
          przedsiębiorcy.
        </p>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4a3f42]">
          <strong>Co publikujemy na profilu nieprzejętym:</strong> przede wszystkim nazwę,
          miejscowość oraz ewentualny publiczny kontakt.{" "}
          <strong>Nie publikujemy pełnego adresu ulicznego z CEIDG</strong> na wizytówce
          niepotwierdzonej — dopóki właściciel nie potwierdzi lokalizacji gabinetu. Pełny adres
          może być widoczny po przejęciu / potwierdzeniu przez właściciela.
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[#1F1A1C]">3. Źródła danych</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4a3f42]">
          Dominującym źródłem katalogu jest publiczny rejestr <strong>CEIDG</strong>. Dodatkowo
          możemy korzystać z publicznie dostępnych informacji ze stron internetowych gabinetów
          oraz innych jawnych źródeł o działalności. Nie kopiujemy zdjęć, opinii ani opisów z
          serwisów trzecich bez odpowiedniej podstawy.
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[#1F1A1C]">4. Cele i podstawa prawna</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4a3f42]">
          Cel główny: prowadzenie katalogu gabinetów kosmetycznych, ułatwienie klientom znalezienia
          lokalu oraz umożliwienie właścicielowi korekty, usunięcia albo przejęcia profilu.
          Podstawa: art. 6 ust. 1 lit. f RODO — prawnie uzasadniony interes administratora. Osoba,
          której dane dotyczą, ma prawo sprzeciwu. Informacje o katalogu CEIDG nie służą jako
          samodzielna podstawa do marketingu usług ODART.
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[#1F1A1C]">5. Odbiorcy</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4a3f42]">
          Dane opublikowane w katalogu są dostępne publicznie w serwisie, a w konsekwencji mogą być
          odczytywane także przez wyszukiwarki internetowe i innych użytkowników sieci. Dane mogą
          być powierzane dostawcom hostingu i utrzymania IT wyłącznie w zakresie niezbędnym do
          działania strony.
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[#1F1A1C]">6. Okres przechowywania</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4a3f42]">
          Dane katalogowe — dopóki służą celowi katalogu albo do skutecznego sprzeciwu / usunięcia /
          ustalenia, że działalność nie istnieje. Rekordy nieopublikowane podlegają ograniczonej
          retencji (brak „magazynu na zapas”). Dane ze zgłoszeń — przez czas obsługi sprawy i
          przedawnienia roszczeń; identyfikatory blokad ponownej publikacji — tak długo, jak
          potrzebne do skutecznego suppress.
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[#1F1A1C]">7. Prawa</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4a3f42]">
          Przysługuje prawo dostępu, sprostowania, usunięcia, ograniczenia przetwarzania, sprzeciwu
          oraz skargi do Prezesa UODO. Zgłoszenia: {CATALOG_ADMIN_EMAIL} albo formularz „Zgłoś błąd
          lub poproś o usunięcie” przy profilu. Nie wymagamy założenia konta ani zakupu usługi, aby
          skorzystać z tych praw.
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[#1F1A1C]">8. Transfery i decyzje automatyczne</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4a3f42]">
          Nie stosujemy zautomatyzowanego podejmowania decyzji w rozumieniu art. 22 RODO w oparciu
          o dane katalogowe. Ewentualne narzędzia analityczne / poczta mogą wiązać się z
          przetwarzaniem poza EOG — zgodnie z polityką prywatności i stosownymi zabezpieczeniami.
        </p>

        <h2 className="mt-8 text-xl font-semibold text-[#1F1A1C]">9. Profil niepotwierdzony</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4a3f42]">
          Oznaczenie profilu niepotwierdzonego oznacza, że właściciel nie potwierdził jeszcze danych
          i nie współpracuje automatycznie z ODART. Po przejęciu profilu właściciel może uzupełnić
          treści i — jeśli zdecyduje — uruchomić rezerwacje.
        </p>
      </main>
      <FooterPortal />
    </>
  );
}
