import type { ClinicListItem } from "@/components/portal/ClinicList";
import { getAllClinicRecords } from "@/lib/skinmatch/clinicsSeed";
import { prismaClinicToRecord } from "@/lib/skinmatch/clinicDb";
import { normalizeCatalogQuery, paginateCatalog } from "./catalogPagination";

type Options = { query: string; city: string; page?: string };
type SearchRecord = { id: string; name: string; city: string };

function selectPage<T extends SearchRecord>(records: T[], options: Options) {
  const q = normalizeCatalogQuery(options.query);
  const city = normalizeCatalogQuery(options.city);
  const matched = records.filter(record =>
    (!city || normalizeCatalogQuery(record.city) === city) &&
    (!q || normalizeCatalogQuery(`${record.name} ${record.city}`).includes(q)));
  matched.sort((a, b) => a.name.localeCompare(b.name, "pl") || a.id.localeCompare(b.id));
  return paginateCatalog(matched, options.page);
}

function toCard({ id, slug, name, city, avatarUrl, specializations, rating, reviewCount }: ClinicListItem): ClinicListItem {
  return { id, slug, name, city, avatarUrl, specializations, rating, reviewCount };
}

/** Only a small search index is scanned; full records are fetched for at most 24 published clinics. */
export async function getCatalogPage(options: Options) {
  try {
    const { getPrisma } = await import("@/lib/db");
    const prisma = getPrisma();
    const index = await prisma.clinic.findMany({
      where: { isPublished: true },
      select: { id: true, name: true, city: true },
    });
    if (index.length) {
      const result = selectPage(index, options);
      const rows = result.items.length ? await prisma.clinic.findMany({
        where: { isPublished: true, id: { in: result.items.map(item => item.id) } },
        take: 24,
      }) : [];
      const byId = new Map(rows.map(row => [row.id, toCard(prismaClinicToRecord(row as Parameters<typeof prismaClinicToRecord>[0]))]));
      return { ...result, items: result.items.flatMap(item => { const card = byId.get(item.id); return card ? [card] : []; }) };
    }
  } catch {
    // Match the existing catalog's seed fallback when the database is unavailable.
  }
  const result = selectPage(getAllClinicRecords(), options);
  return { ...result, items: result.items.map(toCard) };
}
