import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogReportForm } from "@/components/clinic/CatalogReportForm";
import { HeaderPortal } from "@/components/portal/HeaderPortal";
import { FooterPortal } from "@/components/portal/FooterPortal";
import { getClinicBySlugAsync } from "@/lib/skinmatch/clinics";
import { CATALOG_RODO_PATH } from "@/lib/catalogListing";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const clinic = await getClinicBySlugAsync(slug);
  return {
    title: clinic ? `Zgłoś zmianę — ${clinic.name}` : "Zgłoś zmianę",
    robots: { index: false, follow: true },
  };
}

export default async function ReportClinicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const clinic = await getClinicBySlugAsync(slug);
  if (!clinic) notFound();

  return (
    <>
      <HeaderPortal />
      <main className="mx-auto max-w-xl px-4 py-12">
        <Link href={`/portal/gabinet/${slug}`} className="text-[14px] text-pink-600 hover:underline">
          ← Wróć do profilu
        </Link>
        <h1 className="mt-4 font-[var(--font-sans)] text-2xl font-semibold text-[#1F1A1C]">
          Zgłoś zmianę dotyczącą profilu
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#4a3f42]">
          Dbamy o aktualność informacji w Salon ODART. Za pomocą tego formularza możesz zgłosić
          błędny adres, telefon lub stronę, zmianę nazwy, zamknięcie działalności, nieprawidłowe
          usługi albo żądanie dotyczące przetwarzania danych osobowych.
        </p>
        <p className="mt-2 text-[15px] text-[#4a3f42]">
          Profil: <strong>{clinic.name}</strong>, {clinic.city}
        </p>
        <CatalogReportForm slug={slug} clinicName={clinic.name} />
        <p className="mt-6 text-[14px] text-[#6F5E64]">
          Szczegóły przetwarzania danych z publicznych źródeł:{" "}
          <Link href={CATALOG_RODO_PATH} className="text-pink-600 hover:underline">
            źródło i przetwarzanie danych
          </Link>
          .
        </p>
      </main>
      <FooterPortal />
    </>
  );
}
