/**
 * Lead Inbox (tools.fotoferia.pl) — odart.pl / salon.odart.pl / hosty w next.config.
 * LEADS_INGEST_URL + LEADS_INGEST_SECRET w .env / .env.local (produkcja).
 */
export async function notifyLeadInbox(payload: Record<string, unknown>): Promise<void> {
  const url = process.env.LEADS_INGEST_URL?.trim();
  const secret = process.env.LEADS_INGEST_SECRET?.trim();
  if (!url || !secret) return;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Leads-Secret": secret,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("[leads] ingest HTTP", res.status);
    }
  } catch (err) {
    console.error("[leads] ingest failed", err);
  }
}