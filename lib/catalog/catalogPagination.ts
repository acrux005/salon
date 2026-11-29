export const CATALOG_PAGE_SIZE = 24;

export function normalizeCatalogQuery(value: string): string {
  return value.toLocaleLowerCase("pl").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").trim();
}

export function paginateCatalog<T>(items: readonly T[], rawPage?: string) {
  const requested = rawPage && /^[1-9]\d*$/.test(rawPage) ? Number(rawPage) : 1;
  const pages = Math.max(1, Math.ceil(items.length / CATALOG_PAGE_SIZE));
  const page = Number.isSafeInteger(requested) ? Math.min(requested, pages) : 1;
  const offset = (page - 1) * CATALOG_PAGE_SIZE;
  return { items: items.slice(offset, offset + CATALOG_PAGE_SIZE), total: items.length, pages, page, offset };
}

export function catalogHref({ page = 1, query = "", city = "" }: { page?: number; query?: string; city?: string }) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (city) params.set("city", city);
  if (page > 1) params.set("page", String(page));
  return `/portal/gabinety${params.size ? `?${params}` : ""}`;
}
