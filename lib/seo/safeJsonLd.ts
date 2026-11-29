/**
 * Bezpieczna serializacja JSON-LD do `<script type="application/ld+json">`.
 * JSON.stringify nie koduje `<`, więc treść użytkownika (np. opinia) może
 * zamknąć znacznik script i wyjść do HTML (XSS). Escapujemy `<` do `\u003c`.
 */
export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
