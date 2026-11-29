"use client";

import { useState } from "react";
import { submitClinicReportAction } from "@/app/actions/catalogListing";

export function CatalogReportForm({ slug, clinicName }: { slug: string; clinicName: string }) {
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("loading");
    setMessage("");
    const res = await submitClinicReportAction(new FormData(e.currentTarget));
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
        Dziękujemy. Sprawdzimy zgłoszenie dotyczące profilu <strong>{clinicName}</strong>.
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
        <span className="mb-1 block text-[14px] font-medium text-[#1F1A1C]">Rodzaj zgłoszenia</span>
        <select name="kind" className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-[15px]">
          <option value="adres">Błędny adres, telefon lub strona</option>
          <option value="nazwa">Zmiana nazwy gabinetu</option>
          <option value="zamkniete">Zamknięcie działalności</option>
          <option value="uslugi">Nieprawidłowo przypisane usługi</option>
          <option value="rodo">Żądanie dotyczące danych osobowych</option>
          <option value="inne">Inne nieaktualne informacje</option>
        </select>
      </label>
      <label className="block">
        <span className="mb-1 block text-[14px] font-medium text-[#1F1A1C]">Twój e-mail (opcjonalnie)</span>
        <input name="contactEmail" type="email" className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-[15px]" />
      </label>
      <label className="block">
        <span className="mb-1 block text-[14px] font-medium text-[#1F1A1C]">Opis</span>
        <textarea name="details" required minLength={8} rows={5} className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-[15px]" />
      </label>
      <p className="text-[13px] text-[#6F5E64]">
        Jeżeli zgłoszenie dotyczy danych osobowych, możemy poprosić o informacje potrzebne do
        potwierdzenia tożsamości.
      </p>
      <button
        type="submit"
        disabled={status === "loading"}
        className="w-full rounded-full border border-neutral-300 bg-white px-4 py-3 text-[15px] font-medium text-[#1F1A1C] hover:border-pink-300 disabled:opacity-60"
      >
        {status === "loading" ? "Wysyłanie…" : "Wyślij zgłoszenie"}
      </button>
    </form>
  );
}
