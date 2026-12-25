# Gemini Project Instructions — Orfanato NIB Frontend

Before making changes, read and follow:

1. [`AGENTS.md`](AGENTS.md)
2. [`docs/ORFANATO_FRONTEND_BEST_PRACTICES.md`](docs/ORFANATO_FRONTEND_BEST_PRACTICES.md)
3. The applicable domain document under `docs/`

Use the existing React/Vite/MUI architecture, shared Axios client, deliberate state ownership, mandatory input and output DTOs for all API operations, mandatory dedicated files for `types` and `constants`, mandatory domain enums for finite sets (no magic strings), mandatory dedicated `utils` files for pure logic, strict typed contracts with NEVER any `any` under any circumstances, responsive accessible UI, API-enforced permission assumptions, and tests for every behavior change. Preserve privacy and unrelated local changes.

E2E: every run starts with ALL e-mail dispatch flags off via the Playwright `setup` project (none left out); a feature that needs an e-mail creates the notification WITH its own per-type flag (see `AGENTS.md`).

**Before pushing any change, run locally all four checks** (Rodolfo's rule, 2026-12-25): `npm run test:unit`, `npm run type-check`, `npm run lint`, and `npm run format:check` — the same checks as the separate CI workflows. Pre-existing reds (scenario matrix since 2026-12-05; Prettier on ~1,224 untouched `src/` files) must not get worse and no new failure may be introduced; format only the files you touched. See "Verification" in `AGENTS.md`.
