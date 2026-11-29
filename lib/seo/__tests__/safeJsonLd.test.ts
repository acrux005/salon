import { describe, expect, it } from "vitest";
import { safeJsonLdStringify } from "@/lib/seo/safeJsonLd";

describe("safeJsonLdStringify", () => {
  it("escapes < so a review cannot break out of script", () => {
    const payload = {
      "@type": "Review",
      reviewBody: '</script><p id="xss">broken</p>',
      author: { name: "A < B" },
    };
    const html = safeJsonLdStringify(payload);
    expect(html).not.toContain("</script>");
    expect(html).toContain("\\u003c/script>");
    expect(html).toContain("\\u003cp id=");
    expect(html).toContain("\\u003c B");
    // Round-trip through JSON.parse still yields original strings.
    expect(JSON.parse(html)).toEqual(payload);
  });

  it("keeps normal text unchanged aside from <", () => {
    const payload = { name: "Beauty Room", rating: 5 };
    expect(safeJsonLdStringify(payload)).toBe(JSON.stringify(payload));
  });
});
