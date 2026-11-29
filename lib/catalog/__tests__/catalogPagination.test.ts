import { describe, expect, it } from "vitest";
import { catalogHref, normalizeCatalogQuery, paginateCatalog } from "../catalogPagination";

describe("catalog pagination", () => {
  const records = Array.from({ length: 49 }, (_, i) => ({ slug: `salon-${i}` }));
  it("keeps every profile reachable without overlaps", () => {
    const pages = ["1", "2", "3"].map(page => paginateCatalog(records, page));
    expect(pages.map(page => page.items.length)).toEqual([24, 24, 1]);
    expect(pages.flatMap(page => page.items)).toEqual(records);
  });
  it.each(["0", "-1", "NaN", "1.5", "Infinity", "9007199254740993"])("handles invalid page %s", raw => {
    expect(paginateCatalog(records, raw).page).toBe(1);
  });
  it("clamps missing pages and handles no results", () => {
    expect(paginateCatalog(records, "999").page).toBe(3);
    expect(paginateCatalog([], "2")).toMatchObject({ items: [], total: 0, pages: 1, page: 1 });
  });
  it("matches Polish city names without accents", () => {
    expect(normalizeCatalogQuery("  ŁÓDŹ ")).toBe("lodz");
    expect(normalizeCatalogQuery("Kołobrzeg")).toBe(normalizeCatalogQuery("Kolobrzeg"));
  });
  it("retains filters in crawlable pagination links", () => {
    const url = new URL(catalogHref({ page: 2, query: "brwi & rzęsy", city: "Łódź" }), "https://salon.odart.pl");
    expect(url.searchParams.get("q")).toBe("brwi & rzęsy");
    expect(url.searchParams.get("city")).toBe("Łódź");
    expect(url.searchParams.get("page")).toBe("2");
    expect(catalogHref({})).toBe("/portal/gabinety");
  });
});
