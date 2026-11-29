# Baseline produkcji — 2026-11-29

Źródło: `/www/wwwroot/salon.odart.pl` (rsync read-only, prod-first).

**Wykluczone:** `.env*`, `data/` (RODO, katalog, jsonl), `prisma/*.db`, `node_modules/`, `.next/`, `*.bak*`.

**Zachowane w repo (mechanizmy):** `scripts/import-ceidg-beauty-woj.py` (kill-switch `data/ceidg-import.disabled`, listy `RODO_SUPPRESS_*`), moduł `lib/catalog/`, strony RODO.

**Baza:** SQLite prod w `prisma/` — tylko B2, nie Git.

**Listy suppress / opt-out operacyjne:** w kodzie + pliki pod `data/` na prod — **backup B2 daily** (`salon.odart.pl` w `APPS[]`).