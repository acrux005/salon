"use server";

import { CATALOG_ADMIN_EMAIL } from "@/lib/catalogListing";
import { appendCatalogRequestLog } from "@/lib/catalog/catalogRequestLog";
import { sendCatalogListingNotify } from "@/lib/email";
import { tryConsume } from "@/lib/rateLimit";

export type CatalogFormResult = { ok: true } | { ok: false; error: string };

function clean(v: unknown, max: number): string {
  return String(v ?? "").trim().slice(0, max);
}

export async function submitClinicClaimAction(formData: FormData): Promise<CatalogFormResult> {
  if (clean(formData.get("_hp"), 20)) return { ok: true };
  const slug = clean(formData.get("slug"), 80).toLowerCase();
  const name = clean(formData.get("contactName"), 120);
  const email = clean(formData.get("contactEmail"), 200).toLowerCase();
  const phone = clean(formData.get("contactPhone"), 40);
  const relation = clean(formData.get("relation"), 40);
  const message = clean(formData.get("message"), 2000);
  const consent = formData.get("privacyConsent") === "on" || formData.get("privacyConsent") === "true";

  if (slug.length < 3) return { ok: false, error: "Brak profilu gabinetu." };
  if (name.length < 2) return { ok: false, error: "Podaj imię i nazwisko." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Podaj poprawny e-mail." };
  if (!consent) return { ok: false, error: "Zaznacz zgodę na przetwarzanie danych zgłoszenia." };
  if (!tryConsume(`claim:${email}`, 5, 60 * 60 * 1000)) {
    return { ok: false, error: "Zbyt wiele zgłoszeń. Spróbuj za godzinę." };
  }

  await appendCatalogRequestLog({
    at: new Date().toISOString(),
    type: "claim",
    slug,
    email,
    contactName: name,
    phone: phone || undefined,
    relation: relation || undefined,
    message: message || undefined,
  });

  const profileUrl = `https://salon.odart.pl/portal/gabinet/${slug}`;
  const sent = await sendCatalogListingNotify({
    subject: `[salon.odart.pl] Przejęcie profilu: ${slug}`,
    to: CATALOG_ADMIN_EMAIL,
    text: [
      "Zgłoszenie przejęcia profilu gabinetu",
      `Profil: ${profileUrl}`,
      `Slug: ${slug}`,
      `Imię i nazwisko: ${name}`,
      `E-mail: ${email}`,
      `Telefon: ${phone || "—"}`,
      `Związek z gabinetem: ${relation || "—"}`,
      "",
      message || "(bez dodatkowej wiadomości)",
    ].join("\n"),
  });
  if (!sent) return { ok: false, error: "Nie udało się wysłać zgłoszenia. Napisz na biuro@odart.pl." };
  return { ok: true };
}

export async function submitClinicReportAction(formData: FormData): Promise<CatalogFormResult> {
  if (clean(formData.get("_hp"), 20)) return { ok: true };
  const slug = clean(formData.get("slug"), 80).toLowerCase();
  const kind = clean(formData.get("kind"), 40);
  const email = clean(formData.get("contactEmail"), 200).toLowerCase();
  const details = clean(formData.get("details"), 2500);
  if (slug.length < 3) return { ok: false, error: "Brak profilu gabinetu." };
  if (details.length < 8) return { ok: false, error: "Opisz, co należy zmienić (min. 8 znaków)." };
  const key = email || slug;
  if (!tryConsume(`report:${key}`, 8, 60 * 60 * 1000)) {
    return { ok: false, error: "Zbyt wiele zgłoszeń. Spróbuj za godzinę." };
  }

  await appendCatalogRequestLog({
    at: new Date().toISOString(),
    type: "report",
    slug,
    kind: kind || undefined,
    email: email || undefined,
    details,
  });

  const profileUrl = `https://salon.odart.pl/portal/gabinet/${slug}`;
  const sent = await sendCatalogListingNotify({
    subject: `[salon.odart.pl] Korekta/usunięcie: ${slug}`,
    to: CATALOG_ADMIN_EMAIL,
    text: [
      "Zgłoszenie zmiany lub usunięcia danych profilu",
      `Profil: ${profileUrl}`,
      `Slug: ${slug}`,
      `Rodzaj: ${kind || "inne"}`,
      `E-mail zgłaszającego: ${email || "—"}`,
      "",
      details,
    ].join("\n"),
  });
  if (!sent) return { ok: false, error: "Nie udało się wysłać zgłoszenia. Napisz na biuro@odart.pl." };
  return { ok: true };
}
