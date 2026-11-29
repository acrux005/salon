import { appendFile, mkdir } from "fs/promises";
import path from "path";

export type CatalogRequestLogEntry = {
  at: string;
  type: "report" | "claim";
  slug: string;
  kind?: string;
  email?: string;
  contactName?: string;
  phone?: string;
  relation?: string;
  details?: string;
  message?: string;
};

function logPath(): string {
  return path.join(process.cwd(), "data", "rodo", "catalog-requests.jsonl");
}

/** Trwały rejestr zgłoszeń katalogu (RODO / korekta / przejęcie). Nie blokuje głównego flow. */
export async function appendCatalogRequestLog(entry: CatalogRequestLogEntry): Promise<void> {
  try {
    const file = logPath();
    await mkdir(path.dirname(file), { recursive: true });
    await appendFile(file, `${JSON.stringify(entry)}\n`, "utf8");
  } catch (e) {
    console.error("[appendCatalogRequestLog]", e);
  }
}
