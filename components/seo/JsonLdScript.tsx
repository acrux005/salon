import { safeJsonLdStringify } from "@/lib/seo/safeJsonLd";

/** Bezpieczny JSON-LD: escapuje `<`, żeby treść nie wychodziła poza blok script. */
export function JsonLdScript({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(data) }}
    />
  );
}
