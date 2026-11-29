import Link from "next/link";
import type { PortalSeoCity } from "@/content/portalCities";

/** Server-rendered city navigation; clinic records never cross a client boundary. */
export function GabinetyCatalogClient({ cities, query }: { cities: PortalSeoCity[]; query: string }) {
  return (
    <section className="rounded-2xl border border-neutral-200/80 bg-neutral-50/60 p-6 sm:p-8">
      <h2 className="font-[var(--font-sans)] text-lg font-semibold text-[#1F1A1C]">Gabinety kosmetyczne wg miasta</h2>
      <p className="mt-2 text-[14px] text-[#6F5E64]">Wyszukaj miasto lub nazwę salonu. Wybierz miasto, aby zobaczyć jego pełną stronę.</p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {cities.slice(0, query ? 80 : 48).map(city => (
          <li key={city.slug}>
            <Link prefetch={false} href={`/portal/gabinety/${city.slug}`} className="inline-flex rounded-full border border-pink-200/90 bg-pink-50/40 px-3.5 py-1.5 text-[13px] font-medium text-[#4a3f42] hover:border-pink-400 hover:text-pink-700">{city.name}</Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[13px] text-[#6F5E64]">
        {cities.length === 0 ? "Brak pasującego miasta. Wyniki dla nazw salonów znajdziesz poniżej." : `Pokazano ${Math.min(cities.length, query ? 80 : 48)} z ${cities.length} miast. Wpisz nazwę w wyszukiwarce, aby zawęzić listę.`}
      </p>
    </section>
  );
}
