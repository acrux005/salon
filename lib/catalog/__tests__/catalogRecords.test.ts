import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ findMany: vi.fn(), seeds: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPrisma: () => ({ clinic: { findMany: mocks.findMany } }) }));
vi.mock("@/lib/skinmatch/clinicsSeed", () => ({ getAllClinicRecords: mocks.seeds }));
vi.mock("@/lib/skinmatch/clinicDb", () => ({ prismaClinicToRecord: (record: unknown) => record }));
import { getCatalogPage } from "../catalogRecords";

const records = Array.from({ length: 50 }, (_, index) => ({
  id: String(index).padStart(3, "0"), slug: `salon-${index}`, name: `Salon ${String(index).padStart(3, "0")}`,
  city: index < 30 ? "Łódź" : "Kołobrzeg", avatarUrl: null, specializations: [], rating: 0, reviewCount: 0,
  kontakt: { email: "not-needed-on-card@example.com" }, description: "large full profile",
}));

describe("catalog server data", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.seeds.mockReturnValue(records); });
  it("loads full records only for the selected page and returns card fields", async () => {
    mocks.findMany.mockResolvedValueOnce(records.map(({ id, name, city }) => ({ id, name, city })))
      .mockResolvedValueOnce(records.slice(24, 48).reverse());
    const result = await getCatalogPage({ query: "", city: "", page: "2" });
    expect(mocks.findMany.mock.calls[0][0]).toEqual({ where: { isPublished: true }, select: { id: true, name: true, city: true } });
    expect(mocks.findMany.mock.calls[1][0]).toEqual({ where: { isPublished: true, id: { in: records.slice(24, 48).map(r => r.id) } }, take: 24 });
    expect(result.items.map(r => r.id)).toEqual(records.slice(24, 48).map(r => r.id));
    expect(result.items[0]).not.toHaveProperty("kontakt");
    expect(result.items[0]).not.toHaveProperty("description");
    expect(result.total).toBe(50);
  });
  it("does not substitute seed records when search has no matches", async () => {
    mocks.findMany.mockResolvedValueOnce(records);
    const result = await getCatalogPage({ query: "no-such-salon", city: "" });
    expect(result.total).toBe(0);
    expect(mocks.findMany).toHaveBeenCalledTimes(1);
    expect(mocks.seeds).not.toHaveBeenCalled();
  });
  it("filters and paginates the seed fallback without Polish accents", async () => {
    mocks.findMany.mockRejectedValueOnce(new Error("database unavailable"));
    const result = await getCatalogPage({ query: "salon", city: "lodz", page: "2" });
    expect(result.total).toBe(30);
    expect(result.items).toHaveLength(6);
    expect(result.items.every(r => r.city === "Łódź")).toBe(true);
  });
});
