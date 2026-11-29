/**
 * Katalog Chełm — karty niezweryfikowane z danych publicznych (CEIDG/PKD 96.02.Z + jawne katalogi firm).
 * Bez konta właściciela, bez zdjęć, bez kopiowania cudzych opisów.
 * Uruchom: npx tsx prisma/seedChelmCatalog.ts
 */
import "dotenv/config";
import { getPrisma } from "../lib/db";

type Row = {
  slug: string;
  name: string;
  address: string;
  phone?: string;
  website?: string;
  nip?: string;
  tags?: string[];
};

const CITY = "Chełm";

const ROWS: Row[] = [
  { slug: "estetica-chelm", name: "Estetica Salon kosmetyczny", address: "ul. Podwalna 8 lok. 1, 22-100 Chełm", phone: "82 562 10 94", nip: "5631850555" },
  { slug: "gabinet-kosmetyczny-szwolezerow-chelm", name: "Gabinet kosmetyczny", address: "ul. 1 Pułku Szwoleżerów 11, 22-100 Chełm", phone: "82 565 28 67", nip: "5631094266" },
  { slug: "iris-alicja-kierska-chelm", name: "Gabinet Kosmetyczny Iris Alicja Kierska", address: "ul. Sienkiewicza 16 lok. 2, 22-100 Chełm", phone: "535 067 975" },
  { slug: "nowoczesna-kosmetyka-fedorczuk-chelm", name: "Gabinet Nowoczesnej Kosmetyki Joanna Fedorczuk", address: "ul. Lubelska 82A, 22-100 Chełm", phone: "600 282 811", website: "https://www.nowoczesna-kosmetyka.eu" },
  { slug: "babeczki-studio-urody-chelm", name: "Babeczki Studio Urody Bogumiła Bienias", address: "ul. Siedlecka 1 lok. 7, 22-100 Chełm", phone: "784 444 608" },
  { slug: "ariel-nails-klaudia-ufnal-chelm", name: "Ariel Nails by Klaudia Ufnal", address: "al. Żołnierzy I Armii Wojska Polskiego 3A lok. 1, 22-100 Chełm", phone: "514 156 556", tags: ["stopy"] },
  { slug: "dominika-zieba-chelm", name: "Dominika Zięba", address: "ul. Przemysłowa 26D lok. 1, 22-100 Chełm", phone: "880 327 065" },
  { slug: "kuznia-piekna-pleskot-chelm", name: "Kuźnia Piękna Salon Kosmetyczno-Podologiczny Joanna Pleskot", address: "ul. Wąska 3, 22-100 Chełm", phone: "509 081 821", website: "https://podolog-chelm.pl", tags: ["stopy"] },
  { slug: "lady-studio-kosmetyczne-chelm", name: "Lady Studio kosmetyczne Dymel K.", address: "ul. Szkolna 16, 22-100 Chełm", phone: "694 465 866" },
  { slug: "matrix-studio-urody-chelm", name: "Matrix Studio urody Krupa E.", address: "ul. Lwowska 24, 22-100 Chełm", phone: "82 563 90 06" },
  { slug: "metamorfoza-wojtas-chelm", name: "Metamorfoza PHU Wojtas M.", address: "ul. 11 Listopada 27A, 22-100 Chełm", phone: "795 426 362" },
  { slug: "monika-grabarczuk-chelm", name: "Monika Grabarczuk", address: "ul. Metalowa 6G, 22-100 Chełm", phone: "609 051 010" },
  { slug: "nailstudio-estera-gieleta-chelm", name: "Nailstudio Estera Gieleta", address: "ul. Powstańców Warszawy 5 lok. 43, 22-100 Chełm", phone: "662 523 454", tags: ["stopy"] },
  { slug: "oliwia-walaszek-beauty-chelm", name: "Oliwia Walaszek Beauty", address: "ul. Pocztowa 19 lok. 6, 22-100 Chełm", phone: "503 457 735" },
  { slug: "livrette-elzbieta-lewczuk-chelm", name: "Salon Urody Livrette Elżbieta Lewczuk", address: "ul. Lubelska 18 lok. 3, 22-100 Chełm", phone: "82 565 30 99", website: "https://www.livrette.pl" },
  { slug: "alina-bem-nails-chelm", name: "Studio Alina Bem Nails", address: "ul. Lubelska 21 lok. 7, 22-100 Chełm", phone: "887 649 145", tags: ["stopy"] },
  { slug: "julia-marzec-studio-urody-chelm", name: "Studio Urody Julia Marzec", address: "ul. Wolności 27 lok. 51, 22-100 Chełm", phone: "519 382 330" },
  { slug: "iwona-betlinska-chelm", name: "Usługi Kosmetyczne Iwona Betlińska", address: "ul. Skibińskiego 3A, 22-100 Chełm", phone: "885 458 822" },
  { slug: "metamorfoza-salon-kupiecki-chelm", name: "Metamorfoza Salon", address: "pl. Kupiecki 10, 22-100 Chełm", phone: "796 876 294" },
  { slug: "yasumi-premi-chelm", name: "Premia Yasumi Chełm", address: "ul. Lwowska 79A, 22-100 Chełm", phone: "82 564 97 70", website: "https://chelm.yasumi.pl" },
  { slug: "glamur-jarosz-chelm", name: "Glamur Studio stylizacji paznokci i wizażu Jarosz B.", address: "ul. Lwowska 13, 22-100 Chełm", tags: ["makijaz", "stopy"] },
  { slug: "salon-uroda-oblonska-chelm", name: "Salon Kosmetyczny Uroda", address: "ul. Obłońska 1A, 22-100 Chełm", nip: "5631588554" },
];

async function main() {
  const prisma = getPrisma();
  let created = 0;
  let updated = 0;
  for (const row of ROWS) {
    const description =
      `${row.name} — gabinet / salon kosmetyczny w Chełmie. Profil niezweryfikowany. ` +
      `Informacje opracowano na podstawie publicznie dostępnych danych (w tym CEIDG / PKD 96.02.Z).`;
    const kontakt = JSON.stringify({
      phone: row.phone || undefined,
      address: row.address,
      website: row.website || undefined,
      nip: row.nip || undefined,
      listingSource: "public_ceidg",
      listingCity: CITY,
      effectsSection: { enabled: false },
      aboutSection: { enabled: false, paragraphs: [] },
      faqSection: { enabled: false, items: [] },
      bookingUrl: `/portal/gabinet/${row.slug}/przejmij`,
    });
    const existing = await prisma.clinic.findUnique({ where: { slug: row.slug }, include: { account: true } });
    const data = {
      name: row.name,
      city: CITY,
      description,
      specializations: JSON.stringify(row.tags || []),
      matchingTags: JSON.stringify([]),
      treatmentIds: JSON.stringify([]),
      kontakt,
      isPublished: true,
      bookingPhoneOnly: true,
      rating: 0,
      reviewCount: 0,
      avatarUrl: null,
    };
    if (existing) {
      if (existing.account) {
        console.log("skip claimed", row.slug);
        continue;
      }
      await prisma.clinic.update({ where: { slug: row.slug }, data });
      updated++;
      console.log("update", row.slug);
    } else {
      await prisma.clinic.create({
        data: {
          slug: row.slug,
          ...data,
        },
      });
      created++;
      console.log("create", row.slug);
    }
  }
  console.log(JSON.stringify({ created, updated, total: ROWS.length, city: CITY }));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    try {
      await getPrisma().$disconnect();
    } catch {
      /* ignore */
    }
  });
