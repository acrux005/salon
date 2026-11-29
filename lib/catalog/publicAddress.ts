/**
 * Publiczny adres na profilu/listingu katalogu.
 * Niezweryfikowane (CEIDG): tylko miejscowość — bez ulicy/lokalu z rejestru.
 * Przejęte: pełny adres podany/potwierdzony przez właściciela.
 */
export function publicCatalogAddress(opts: {
  claimed: boolean;
  city: string;
  address?: string | null;
}): string {
  const city = (opts.city || "").trim();
  if (opts.claimed) {
    const full = (opts.address || "").trim();
    return full || city;
  }
  return city || "—";
}
