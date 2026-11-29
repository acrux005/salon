import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogClaimForm } from "@/components/clinic/CatalogClaimForm";
import { HeaderPortal } from "@/components/portal/HeaderPortal";
import { FooterPortal } from "@/components/portal/FooterPortal";
import { getClinicBySlugAsync } from "@/lib/skinmatch/clinics";
import { clinicReportPath } from "@/lib/catalogListing";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const clinic = await getClinicBySlugAsync(slug);
  return {
    title: clinic ? `Przejmij profil — ${clinic.name}` : "Przejmij profil",
    robots: { index: false, follow: true },
  };
}

export default async function ClaimClinicPage({ params }: { params: Promise<{ slug: string }> }) {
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
          Przejmij profil swojego gabinetu
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#4a3f42]">
          Jeżeli prowadzisz <strong>{clinic.name}</strong> ({clinic.city}) albo jesteś osobą
          upoważnioną do zarządzania jego informacjami, możesz przejąć profil w Salon ODART.
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-[#4a3f42]">
          Po weryfikacji otrzymasz możliwość samodzielnego zarządzania informacjami na profilu.
        </p>
        <h2 className="mt-8 text-lg font-semibold text-[#1F1A1C]">Po przejęciu profilu możesz</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] text-[#4a3f42]">
          <li>aktualizować dane gabinetu,</li>
          <li>dodać własny opis,</li>
          <li>publikować własne zdjęcia,</li>
          <li>prezentować zabiegi i usługi,</li>
          <li>uzupełnić cennik,</li>
          <li>podać godziny przyjęć,</li>
          <li>dodać dane kontaktowe,</li>
          <li>uruchomić dodatkowe funkcje dostępne dla gabinetów.</li>
        </ul>
        <h2 className="mt-8 text-lg font-semibold text-[#1F1A1C]">Jak wygląda weryfikacja?</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4a3f42]">
          Podaj swoje dane oraz informacje pozwalające potwierdzić związek z gabinetem. W razie
          potrzeby możemy poprosić o dodatkowe potwierdzenie. Przejęcie profilu i korzystanie z
          portalu Salon ODART jest bezpłatne — bez abonamentu i bez prowizji.
        </p>
        <CatalogClaimForm slug={slug} clinicName={clinic.name} />
        <p className="mt-6 text-[14px] text-[#6F5E64]">
          Nie jesteś właścicielem, ale zauważyłeś błąd?{" "}
          <Link href={clinicReportPath(slug)} className="text-pink-600 hover:underline">
            Zgłoś nieaktualne dane
          </Link>
        </p>
      </main>
      <FooterPortal />
    </>
  );
}
