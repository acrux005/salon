/** Nazwa handlowa vs nazwa rejestrowa (CEIDG) na profilach katalogowych. */

export type CatalogClinicNameParts = {
  /** Nagłówek (marka / skrót) — bez imienia i nazwiska. */
  displayName: string;
  /**
   * Pełna nazwa z rejestru — TYLKO dla przejętych profili (claimed).
   * Nieprzejęte katalogi CEIDG: zawsze null (RODO — nie publikować nazwiska).
   */
  legalName: string | null;
};

const FIRST_NAMES = new Set(
  [
    "anna", "agnieszka", "aleksandra", "alicja", "alina", "alona", "aneta", "anita", "agata",
    "angelika", "anastazja", "barbara", "beata", "bogumila", "boguslawa", "bozena", "celina",
    "dagmara", "danuta", "daria", "diana", "dominika", "dorota", "edyta", "elzbieta", "emilia",
    "ewa", "ewelina", "gabriela", "genowefa", "grazyna", "halina", "hanna", "helena", "henryka",
    "ilona", "iryna", "iwona", "izabela", "jadwiga", "joanna", "jolanta", "jowita", "justyna",
    "kamil", "kamila", "karina", "karolina", "katarzyna", "kinga", "klaudia", "krystyna",
    "liubov", "liudmyla", "lucyna", "magdalena", "maiia", "malgorzata", "malwina", "marlena",
    "marta", "martyna", "marzena", "milena", "monika", "natalia", "nataliia", "nikola", "oksana",
    "olena", "olga", "patrycja", "paulina", "renata", "sabina", "sandra", "svitlana", "sylwia",
    "teodozja", "teresa", "tetiana", "urszula", "viktoria", "viktoriia", "viktoriya", "weronika",
    "wioletta", "yulia", "yuliia", "zaneta", "zuzanna",
    "adam", "aleksander", "andrzej", "artur", "bartosz", "dawid", "dariusz", "edward", "grzegorz",
    "jakub", "jan", "janusz", "jerzy", "kacper", "krzysztof", "lukasz", "maciej", "marek",
    "mariusz", "marcin", "michal", "pawel", "piotr", "przemyslaw", "rafal", "robert", "sebastian",
    "slawomir", "tomasz", "wojciech", "zbigniew", "roman", "oleksandr", "oleh", "serhii", "andrii",
    "dmytro", "ivan", "maryna", "ksenia", "yevhen", "kostiantyn",
  ].map((s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l"))
);

const BRAND_STOP = new Set(
  [
    "salon", "fryzjer", "kosmetyka", "beauty", "studio", "gabinet", "spa", "nails", "nail", "bar",
    "room", "centrum", "firma", "uslugi", "makeup", "make", "permanentny", "manicure", "pedicure",
    "barber", "barbershop", "instytut", "klinika", "laser", "by", "and", "the", "of", "urody",
    "kosmetyczny", "kosmetyczna", "kosmetyczne", "fryzjerski", "fryzjerska", "fryzjerskie",
    "stylizacji", "paznokci", "estetica", "atelier", "hair", "lashes", "lash", "brow", "brows",
    "med", "clinic", "house", "kacik", "zaklad", "pracownia",
  ].map((s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l"))
);

function foldToken(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]/g, "");
}

function isSurnameToken(tok: string): boolean {
  const a = foldToken(tok);
  if (!a || a.length < 3) return false;
  const a0 = a.split("-")[0] || a;
  if (FIRST_NAMES.has(a) || FIRST_NAMES.has(a0)) return false;
  if (BRAND_STOP.has(a) || BRAND_STOP.has(a0)) return false;
  return true;
}

function looksLikePolishSurname(tok: string): boolean {
  const a = foldToken(tok);
  if (!isSurnameToken(tok) || a.length < 4) return false;
  return /(ski|ska|cki|cka|dzki|dzka|czyk|czak|owicz|ewicz|ewski|ewska|ak|ek|uk|yk|ycz|iec|ec|ic)$/.test(
    a
  );
}

/** Usuwa pary imię+nazwisko oraz nazwisko+imię z publicznej nazwy. */
export function stripPersonalNamePairs(raw: string): string {
  const tokens = (raw ?? "").trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return "";
  const keep: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    const a = foldToken(tokens[i]);
    const b = i + 1 < tokens.length ? foldToken(tokens[i + 1]) : "";
    const b0 = b.split("-")[0] || b;

    // Imię Nazwisko
    if (
      a &&
      FIRST_NAMES.has(a) &&
      b &&
      b.length >= 3 &&
      !FIRST_NAMES.has(b0) &&
      !BRAND_STOP.has(b) &&
      !BRAND_STOP.has(b0)
    ) {
      i += 2;
      continue;
    }

    // Nazwisko Imię (CEIDG: STELMASZUK DANUTA)
    if (b && FIRST_NAMES.has(b) && looksLikePolishSurname(tokens[i])) {
      i += 2;
      continue;
    }

    keep.push(tokens[i]);
    i += 1;
  }
  return keep.join(" ").replace(/\s+/g, " ").replace(/^[\s,.\-/]+|[\s,.\-/]+$/g, "").trim();
}

/**
 * Rozdziela nazwy typu: `" CALL OF BEAUTY"LIUDMYLA MISHCHENKO`
 * albo `Firma "KRÓL" Katarzyna Król`.
 * Publiczny displayName jest bez imienia/nazwiska.
 */
export function splitCatalogClinicName(raw: string): CatalogClinicNameParts {
  const input = (raw ?? "").trim();
  if (!input) return { displayName: "", legalName: null };

  let brand = "";

  const quoted = input.match(
    /^(?:[^"„«]*?)["„«]\s*([^"”»]+?)\s*["”»]\s*[,.-]?\s*(.+)$/
  );
  if (quoted) {
    brand = quoted[1].replace(/\s+/g, " ").trim();
  }

  if (!brand) {
    const dash = input.match(/^(.+?)\s+[—–-]\s+(.+)$/);
    if (dash) {
      const left = dash[1].replace(/^["„«\s]+|["”»\s]+$/g, "").trim();
      const right = dash[2].trim();
      if (left && right && right.split(/\s+/).length >= 2) {
        brand = left;
      }
    }
  }

  if (!brand) {
    brand = input.replace(/^["„«\s]+|["”»\s]+$/g, "").replace(/\s+/g, " ").trim();
  }

  const stripped = stripPersonalNamePairs(brand);
  const displayName = stripped || "Salon beauty";
  return { displayName, legalName: null };
}
