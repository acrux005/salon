import { readFile } from "fs/promises";
import path from "path";

let cache: Map<string, string> | null = null;
let cacheAt = 0;
const TTL_MS = 60_000;

function redirectsPath(): string {
  return path.join(process.cwd(), "data", "clinic-slug-redirects.json");
}

async function loadMap(): Promise<Map<string, string>> {
  const now = Date.now();
  if (cache && now - cacheAt < TTL_MS) return cache;
  try {
    const raw = await readFile(redirectsPath(), "utf8");
    const obj = JSON.parse(raw) as Record<string, string>;
    cache = new Map(Object.entries(obj));
    cacheAt = now;
    return cache;
  } catch {
    cache = new Map();
    cacheAt = now;
    return cache;
  }
}

/** Stary slug CEIDG → nowy (bez nazwiska). */
export async function resolveClinicSlugRedirect(slug: string): Promise<string | null> {
  const map = await loadMap();
  return map.get(slug) ?? null;
}
