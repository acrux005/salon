"use client";

import { useState } from "react";
import { submitClinicClaimAction } from "@/app/actions/catalogListing";

export function CatalogClaimForm({ slug, clinicName }: { slug: string; clinicName: string }) {
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("loading");
    setMessage("");
    const res = await submitClinicClaimAction(new FormData(e.currentTarget));
    if (res.ok) {
      setStatus("ok");
      return;
    }
    setStatus("error");
    setMessage(res.error);
  }

  if (status === "ok") {
    return (
      <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[15px] text-emerald-900">
        Zgłoszenie wysłane. Skontaktujemy się w sprawie weryfikacji profilu{" "}
        <strong>{clinicName}</strong>.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <input type="hidden" name="slug" value={slug} />
      <input type="text" name="_hp" tabIndex={-1} autoComplete="off" className="hidden" />
      {status === "error" && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-[14px] text-red-700">{message}</p>
      )}
      <label className="block">
        <span className="mb-1 block text-[14px] font-medium text-[#1F1A1C]">Imię i nazwisko</span>
        <input name="contactName" required minLength={2} className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-[15px]" />
      </label>
      <label className="block">
        <span className="mb-1 block text-[14px] font-medium text-[#1F1A1C]">E-mail</span>
        <input name="contactEmail" type="email" required className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-[15px]" />
      </label>
      <label className="block">
        <span className="mb-1 block text-[14px] font-medium text-[#1F1A1C]">Telefon</span>
        <input name="contactPhone" type="tel" className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-[15px]" />
      </label>
      <label className="block">
        <span className="mb-1 block text-[14px] font-medium text-[#1F1A1C]">Związek z gabinetem</span>
        <select name="relation" className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-[15px]">
          <option value="wlasciciel">Właściciel / prowadzący</option>
          <option value="upowazniony">Osoba upoważniona</option>
        </select>
      </label>
      <label className="block">
        <span className="mb-1 block text-[14px] font-medium text-[#1F1A1C]">Dodatkowe informacje (opcjonalnie)</span>
        <textarea name="message" rows={4} className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-[15px]" />
      </label>
      <label className="flex items-start gap-2 text-[13px] text-[#4a3f42]">
        <input type="checkbox" name="privacyConsent" required className="mt-1" />
        <span>
          Wyrażam zgodę na przetwarzanie danych z tego formularza w celu weryfikacji i przejęcia
          profilu (art. 6 ust. 1 lit. b i f RODO).
        </span>
      </label>
      <button
        type="submit"
        disabled={status === "loading"}
        className="w-full rounded-full bg-pink-500 px-4 py-3 text-[15px] font-medium text-white hover:bg-pink-600 disabled:opacity-60"
      >
        {status === "loading" ? "Wysyłanie…" : "Rozpocznij weryfikację"}
      </button>
    </form>
  );
}
