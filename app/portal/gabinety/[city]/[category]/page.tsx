import Link from "next/link";
import { notFound } from "next/navigation";
import { getPortalCityBySlug } from "@/content/portalCities";
import { CityCatalog } from "@/components/portal/CityCatalog";
import { formatCityLocativePhrase } from "@/lib/portalCitySeo";
import { loadCityCatalog } from "@/lib/catalog/loadCityCatalog";
import {
  BEAUTY_CATEGORY_BY_SLUG,
  MIN_CATEGORY_INDEX_COUNT,
  type BeautyCategorySlug,
} from "@/lib/catalog/beautyCategories";
import { ChevronRight } from "lucide-react";

type Props = {
  params: Promise<{ city: string; category: string }>;
  searchParams?: Promise<{ strona?: string }>;
};

const SITE_URL = "https://salon.odart.pl";

function isCategorySlug(value: string): value is BeautyCategorySlug {
  return value in BEAUTY_CATEGORY_BY_SLUG;
}

export const dynamicParams = true;

export async function generateMetadata({ params }: Props) {
  const { city: slug, category: categorySlug } = await params;
  const city = getPortalCityBySlug(slug);
  if (!city || !isCategorySlug(categorySlug)) return { title: "Gabinety" };
  const category = BEAUTY_CATEGORY_BY_SLUG[categorySlug];
  const { categoryCounts } = await loadCityCatalog(city.name);
  const count = categoryCounts[categorySlug] ?? 0;
  if (count === 0) return { title: category.label };
  const indexable = count >= MIN_CATEGORY_INDEX_COUNT;
  const locPhrase = formatCityLocativePhrase(city);
  const title = `${category.label} ${city.name} — ${count} salonów`;
  const description = `Szukasz: ${category.label.toLowerCase()} w ${locPhrase}? ${count} profili w katalogu Zabiegów Odart. Dane z rejestrów publicznych i zgłoszeń właścicieli.`;
  const canonical = `${SITE_URL}/portal/gabinety/${slug}/${categorySlug}`;
  return {
    title,
    description,
    alternates: { canonical },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title, description, url: canonical, locale: "pl_PL", siteName: "Zabiegi Odart" },
  };
}

export default async function GabinetyCityCategoryPage({ params, searchParams }: Props) {
  const { city: slug, category: categorySlug } = await params;
  const sp = searchParams ? await searchParams : {};
  const city = getPortalCityBySlug(slug);
  if (!city || !isCategorySlug(categorySlug)) notFound();

  const category = BEAUTY_CATEGORY_BY_SLUG[categorySlug];
  const { listings, categoryCounts } = await loadCityCatalog(city.name);
  const count = categoryCounts[categorySlug] ?? 0;
  if (count === 0) notFound();

  const locPhrase = formatCityLocativePhrase(city);
  const initialPage = Math.max(1, Number(sp.strona || "1") || 1);

  return (
    <article className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Nawigacja breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 font-[var(--font-sans)] text-[13px] text-[#6F5E64]">
          <li>
            <Link href="/portal/gabinety" className="hover:text-pink-600">
              Gabinety
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight className="h-3.5 w-3.5" />
          </li>
          <li>
            <Link href={`/portal/gabinety/${slug}`} className="hover:text-pink-600">
              {city.name}
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight className="h-3.5 w-3.5" />
          </li>
          <li className="font-medium text-[#1F1A1C]">{category.label}</li>
        </ol>
      </nav>

      <header className="mb-8">
        <h1 className="font-[var(--font-serif)] text-3xl font-medium text-[#1F1A1C] sm:text-4xl">
          {category.label} — {city.name}
        </h1>
        <p className="mt-3 max-w-3xl font-[var(--font-sans)] text-[15px] leading-relaxed text-[#6F5E64]">
          {count} {count === 1 ? "profil" : count < 5 ? "profile" : "profili"} w kategorii „{category.label.toLowerCase()}” w{" "}
          {locPhrase}. Dane pochodzą z publicznych rejestrów i zgłoszeń właścicieli — zakres oferty może być niepełny, dopóki
          profil nie zostanie przejęty.
        </p>
      </header>

      <CityCatalog
        listings={listings}
        citySlug={slug}
        cityName={city.name}
        activeCategory={categorySlug}
        categoryCounts={categoryCounts}
        initialPage={initialPage}
      />
    </article>
  );
}
