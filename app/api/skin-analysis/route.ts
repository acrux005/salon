import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { type SkinProfile, VALID_TYP_SKORY } from "@/lib/skinLogic";
import { getClientIp } from "@/lib/contactAntiSpam";
import { tryConsume } from "@/lib/rateLimit";

const SYSTEM_PROMPT = `Jesteś asystentem kosmetologicznym. Nie stawiasz diagnozy medycznej. Nie zalecasz leków. Dajesz ogólne sugestie pielęgnacyjne i kierunki zabiegowe.
Masz użyć tylko listy zabiegów przekazanej w polu treatments – nie wymyślaj innych.
Odpowiedz wyłącznie poprawnym JSON, bez markdown i bez tekstu przed/po.`;

const MAX_TREATMENTS = 40;
const MAX_TREATMENT_LEN = 120;

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    if (!tryConsume(`skin-analysis:ip:${ip}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Limit analiz wyczerpany. Spróbuj ponownie później." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Nieprawidłowe ciało żądania" }, { status: 400 });
    }
    const { profile, treatments } = body as {
      profile?: SkinProfile;
      treatments?: string[];
    };

    if (!profile || !Array.isArray(treatments)) {
      return NextResponse.json(
        { error: "Brak wymaganych pól: profile, treatments" },
        { status: 400 }
      );
    }

    if (treatments.length > MAX_TREATMENTS) {
      return NextResponse.json(
        { error: `Maksymalnie ${MAX_TREATMENTS} zabiegów na zapytanie.` },
        { status: 400 }
      );
    }
    const safeTreatments = treatments
      .filter((t): t is string => typeof t === "string")
      .map((t) => t.trim().slice(0, MAX_TREATMENT_LEN))
      .filter(Boolean)
      .slice(0, MAX_TREATMENTS);

    const typ = profile.typ_skory;
    if (!typ || !VALID_TYP_SKORY.includes(typ)) {
      return NextResponse.json(
        { error: "Nieprawidłowy profile.typ_skory (dozwolone: sucha, normalna, tlusta)" },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Brak konfiguracji OPENAI_API_KEY" },
        { status: 500 }
      );
    }

    const openai = new OpenAI({ apiKey });

    const userPrompt = `Na podstawie poniższego profilu skóry i listy zabiegów wygeneruj wynik analizy.

Profil (JSON):
${JSON.stringify(profile, null, 2)}

Lista zabiegów do użycia (tylko te możesz polecać):
${safeTreatments.join("\n")}

Zwróć JSON z dokładnie tymi polami (bez innych):
- summary: string (2-3 zdania, Twój profil skóry – krótki opis)
- treatmentsText: string (tekst z listą punktową zabiegów, w formacie "• zabieg1\\n• zabieg2")
- homeCare: string (tekst z listą punktową ogólnych wskazówek pielęgnacji domowej)
- disclaimer: string (1 zdanie: że to nie zastępuje konsultacji u kosmetyczki/lekarza)`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return NextResponse.json(
        { error: "Pusta odpowiedź z OpenAI" },
        { status: 500 }
      );
    }

    const parsed = JSON.parse(content) as {
      summary?: string;
      treatmentsText?: string;
      homeCare?: string;
      disclaimer?: string;
    };

    return NextResponse.json({
      summary: parsed.summary ?? "",
      treatmentsText: parsed.treatmentsText ?? "",
      homeCare: parsed.homeCare ?? "",
      disclaimer: parsed.disclaimer ?? "",
    });
  } catch (err) {
    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Nieprawidłowy JSON w odpowiedzi" },
        { status: 500 }
      );
    }
    console.error("skin-analysis API error:", err);
    return NextResponse.json(
      { error: "Błąd podczas generowania wyniku" },
      { status: 500 }
    );
  }
}
