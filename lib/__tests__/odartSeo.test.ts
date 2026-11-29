import { beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ host: "odart.pl" }));
vi.mock("next/headers", () => ({ headers: () => new Headers({ host: state.host }) }));
vi.mock("@/lib/restaurantDb", () => ({ getRestaurants: vi.fn(async () => []) }));
vi.mock("@/lib/skinmatch/clinics", () => ({ getAllClinicRecordsAsync: vi.fn(async () => []) }));
vi.mock("@/lib/skinmatch/treatmentsDb", () => ({ getTreatmentSlugsForSitemapAsync: vi.fn(async () => []) }));
vi.mock("@/lib/portalCitySeo", () => ({ getIndexableCitySlugsForSitemap: vi.fn(async () => []) }));
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { isOdartMainHost } from "@/lib/odartSite";

describe("ODART host isolation", () => {
  beforeEach(() => { state.host = "odart.pl"; });
  it.each(["odart.pl", "www.odart.pl", "odart.pl:3010"])("uses ODART robots for %s", async (host) => {
    state.host = host;
    expect(await robots()).toEqual({
      rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
      sitemap: "https://odart.pl/sitemap.xml", host: "https://odart.pl",
    });
  });
  it("preserves salon robots", async () => {
    state.host = "salon.odart.pl";
    const result = await robots();
    expect(result.sitemap).toBe("https://salon.odart.pl/sitemap.xml");
    expect(result.rules).toEqual([expect.objectContaining({ disallow: expect.arrayContaining(["/portal/admin/", "/api/"]) })]);
  });
  it("lists portfolio once and includes only ODART URLs", async () => {
    const urls = (await sitemap()).map(entry => entry.url);
    expect(urls.filter(url => url === "https://odart.pl/portfolio/")).toHaveLength(1);
    expect(urls).toContain("https://odart.pl/strony-internetowe/");
    expect(urls.every(url => new URL(url).hostname === "odart.pl")).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
  });
  it.each(["salon.odart.pl", "zamow.odart.pl", "odart.pl.example.com"])("does not treat %s as ODART", host => {
    expect(isOdartMainHost(host)).toBe(false);
  });
});
