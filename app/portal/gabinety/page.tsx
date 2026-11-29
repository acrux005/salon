import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { catalogHref, normalizeCatalogQuery } from "@/lib/catalog/catalogPagination";
import { PORTAL_LOCALE } from "@/content/portalLocale";
import { PORTAL_SEO_CITIES } from "@/content/portalCities";
import { getCatalogPage } from "@/lib/catalog/catalogRecords";
import { ClinicList } from "@/components/portal/ClinicList";
import { GabinetyCatalogClient } from "@/components/portal/GabinetyCatalogClient";

const SITE_URL = "https://salon.odart.pl";

const catalogMetadata = {
  title: `Gabinety kosmetyczne – ${PORTAL_LOCALE.regionLabel}`,
  description: `Lista gabinetów kosmetycznych w ${PORTAL_LOCALE.regionLong}. Sprawdź ofertę, opinie i umów wizytę. Profesjonalne salony kosmetyczne – twarz, ciało, paznokcie.`,
  alternates: { canonical: `${SITE_URL}/portal/gabinety` },
  openGraph: {
    title: `Gabinety kosmetyczne – ${PORTAL_LOCALE.regionLabel}`,
    description: `Lista gabinetów kosmetycznych w ${PORTAL_LOCALE.regionLong}. Sprawdź ofertę, opinie i umów wizytę online.`,
    url: `${SITE_URL}/portal/gabinety`,
    locale: "pl_PL",
    siteName: "Zabiegi Odart",
  },
};

type Params = { city?: string | string[]; q?: string | string[]; page?: string | string[] };
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
type Props = { searchParams: Params };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = first(searchParams.q)?.trim().slice(0, 120) || "";
  const city = first(searchParams.city)?.trim().slice(0, 120) || "";
  const rawPage = first(searchParams.page);
  const page = /^[1-9]\d*$/.test(rawPage || "") ? Number(rawPage) : 1;
  const hasFilters = Boolean(query || city);
  return {
    ...catalogMetadata,
    title: `${city ? `Gabinety kosmetyczne – ${city}` : `Gabinety kosmetyczne – ${PORTAL_LOCALE.regionLabel}`}${page > 1 && Number.isSafeInteger(page) ? ` – strona ${page}` : ""}`,
    alternates: { canonical: `${SITE_URL}${catalogHref({ page: Number.isSafeInteger(page) ? page : 1, query, city })}` },
    ...(hasFilters ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function GabinetyPage({ searchParams }: Props) {
  const query = first(searchParams.q)?.trim().slice(0, 120) || "";
  const city = first(searchParams.city)?.trim().slice(0, 120) || "";
  const q = normalizeCatalogQuery(query);
  const result = await getCatalogPage({ query, city, page: first(searchParams.page) });
  if (first(searchParams.page) && first(searchParams.page) !== String(result.page)) {
    redirect(catalogHref({ page: result.page, query, city }));
  }
  const cities = q ? PORTAL_SEO_CITIES.filter(city => normalizeCatalogQuery(`${city.name} ${city.locative}`).includes(q)) : PORTAL_SEO_CITIES;
  const cards = result.items;
  const pageNumbers = Array.from(new Set([1, result.page - 1, result.page, result.page + 1, result.pages]))
    .filter(page => page >= 1 && page <= result.pages).sort((a, b) => a - b);

  return (
    <article className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="font-[var(--font-serif)] text-3xl font-medium text-[#1F1A1C] sm:text-4xl">
          {city ? `Gabinety kosmetyczne – ${city}` : `Gabinety kosmetyczne w ${PORTAL_LOCALE.regionLong}`}
        </h1>
        <p className="mt-3 max-w-3xl text-[15px] text-[#6F5E64]">Wyszukaj salon lub miasto i sprawdź informacje na profilu. Dostępność usług i rezerwacji zależy od gabinetu.</p>
      </header>

      <form action="/portal/gabinety" method="get" className="mb-8 flex flex-wrap items-end gap-3">
        {city && <input type="hidden" name="city" value={city} />}
        <label className="flex min-w-0 flex-1 flex-col gap-2 text-sm text-[#6F5E64]">
          Szukaj miasta lub gabinetu
          <input type="search" name="q" defaultValue={query} maxLength={120} placeholder="Np. Kołobrzeg, Łódź lub nazwa salonu" className="h-11 rounded-xl border border-neutral-200 bg-white px-4 text-[#1F1A1C] focus:border-pink-400" />
        </label>
        <button type="submit" className="h-11 rounded-full bg-pink-500 px-6 font-medium text-white hover:bg-pink-600">Szukaj</button>
        {(query || city) && <Link href="/portal/gabinety" className="px-3 py-3 text-sm text-pink-600">Wyczyść filtry</Link>}
      </form>

      {!city && <GabinetyCatalogClient cities={cities} query={query} />}
      <section aria-labelledby="lista-gabinetow" className="mt-8">
        <h2 id="lista-gabinetow" className="text-xl font-semibold text-[#1F1A1C]">
          {query ? `Wyniki dla „${query}”` : "Gabinety w katalogu"}
        </h2>
        <p className="mt-2 text-sm text-[#6F5E64]">
          {result.total ? `Wyświetlono ${result.offset + 1}–${result.offset + cards.length} z ${result.total} gabinetów. Strona ${result.page} z ${result.pages}.` : "Brak wyników. Spróbuj innej nazwy lub miasta."}
        </p>
        <div className="mt-6"><ClinicList clinics={cards} city={city || undefined} /></div>
        {result.pages > 1 && (
          <nav aria-label="Strony katalogu gabinetów" className="mt-8 flex flex-wrap items-center gap-2">
            {result.page > 1 && <Link prefetch={false} href={catalogHref({ page: result.page - 1, query, city })} className="rounded-full border border-pink-200 px-4 py-2 text-pink-700">Poprzednia</Link>}
            {pageNumbers.map((page, index) => <span key={page} className="inline-flex items-center gap-2">
              {index > 0 && page - pageNumbers[index - 1] > 1 && <span aria-hidden>…</span>}
              <Link prefetch={false} href={catalogHref({ page, query, city })} aria-current={page === result.page ? "page" : undefined} aria-label={`Strona ${page}`} className={`rounded-full border px-4 py-2 ${page === result.page ? "border-pink-500 bg-pink-500 text-white" : "border-pink-200 text-pink-700"}`}>{page}</Link>
            </span>)}
            {result.page < result.pages && <Link prefetch={false} href={catalogHref({ page: result.page + 1, query, city })} className="rounded-full border border-pink-200 px-4 py-2 text-pink-700">Następna</Link>}
          </nav>
        )}
      </section>

      <section className="mt-16 border-t border-neutral-200/60 pt-12">
        <h2 className="font-[var(--font-sans)] text-lg font-semibold text-[#1F1A1C]">
          Dlaczego warto wybrać gabinet przez Zabiegi Odart?
        </h2>
        <ul className="mt-4 space-y-3 font-[var(--font-sans)] text-[15px] leading-relaxed text-[#6F5E64]">
          <li>
            <strong className="text-[#1F1A1C]">Dopasowanie do potrzeb skóry</strong> – każdy gabinet w
            naszej bazie ma określone specjalizacje (np. trądzik, anti-aging, skóra naczynkowa). Dzięki
            temu nie trafisz do salonu, który nie obsługuje Twojego problemu.
          </li>
          <li>
            <strong className="text-[#1F1A1C]">Opinie i oceny</strong> – pokazujemy realne opinie
            klientów, które pomogą Ci podjąć świadomą decyzję.
          </li>
          <li>
            <strong className="text-[#1F1A1C]">Rezerwacja online</strong> – większość gabinetów oferuje
            umawianie wizyt przez internet. Sprawdź dostępność i zarezerwuj termin w kilka minut.
          </li>
          <li>
            <strong className="text-[#1F1A1C]">Oferta dopasowana do lokalizacji</strong> – działamy na
            terenie {PORTAL_LOCALE.regionLong}, więc łatwo znajdziesz gabinet blisko domu, pracy lub na
            wyjeździe.
          </li>
        </ul>
      </section>
    </article>
  );
}
