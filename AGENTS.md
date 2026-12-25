# Repository Instructions — Orfanato NIB Frontend

## Scope

These instructions apply to the entire `orfanatonib-app` repository.

## Mandatory Source of Truth

Before modifying any source, test, configuration, or documentation file, read and comply with:

- [`docs/ORFANATO_FRONTEND_BEST_PRACTICES.md`](docs/ORFANATO_FRONTEND_BEST_PRACTICES.md)
- the applicable domain document under `docs/`.

The frontend best-practices document is the canonical detailed guide. This file is the always-loaded entrypoint and does not replace it.

## Repository Context

- Application: Orfanato NIB frontend.
- Stack: React 19, strict TypeScript, Vite, React Router, Material UI/Emotion, Redux Toolkit, Axios, React Hook Form/Yup, Vitest/Testing Library (unit specs), and Playwright (unit rules in Node plus real-browser flows).
- Backend contract: sibling repository `../orfanatonib-api`.
- User-facing language: Portuguese. Engineering documentation and code identifiers: English.

## Non-Negotiable Rules

1. Use `src/config/axiosConfig.ts` for every HTTP operation. Do not duplicate Axios instances, authentication headers, token refresh, or global error handling.
2. Keep domain code under `src/features/<feature>/`; shared UI under `src/components/common/`; routed composition under `src/pages/`.
3. Choose one owner per state value: local React state, Redux, or cache. Do not mirror the same server response across them.
4. Cache keys must include every result-changing filter; mutations must invalidate or update only related queries; cache instances must be stable.
5. Components must not call Axios directly or own backend business rules.
6. NEVER use `any` under any circumstances. Always define explicit input DTOs (request payloads/params) and output DTOs (response contracts) for every API integration and operation. ALWAYS use enums for roles, statuses, weekdays, domain options, and finite sets (never magic strings).
7. ALWAYS create dedicated files for `types` (`types.ts` or `types/` files) and `constants` (`constants.ts`) — never declare types, interfaces, magic numbers, or hardcoded config constants inline inside components, hooks, or pages.
8. ALWAYS create dedicated `utils` / helper files (e.g., `src/features/<feature>/utils.ts` or `src/utils/`) for reusable pure functions, formatters, and data transformations instead of duplicating logic inline inside components, hooks, or pages.
9. Reuse Material UI, shared components, route guards, and the global error pipeline before creating alternatives.
10. Every screen and interaction must be mobile-first, keyboard-accessible, and usable with 44 × 44 px touch targets.
11. The API is the authorization authority. UI guards do not replace backend checks for admin, leader, staff, shelter, or child access.
12. Never log or persist tokens or unnecessary personal data about sheltered people, guardians, contacts, or ministry participants.
13. Every behavior change requires tests. Bug fixes require a regression test.
14. Update the applicable domain documentation when a flow or contract changes.
15. Do not modify environment, deployment, or infrastructure files unless explicitly requested.
16. Preserve unrelated user changes and keep the final diff limited to the requested outcome.
17. Every rendered component created or edited must expose a stable, descriptive `data-testid` for Playwright. Also tag critical or ambiguous controls, overlays, and loading/empty/error states. Use kebab-case domain/component/element names; never derive selectors from translated copy, CSS classes, array indexes, random values, or React-generated IDs. Use the HTML `id` attribute only for unique document identity and accessibility relationships (`label`, `aria-labelledby`, `aria-describedby`).

## Required Implementation Workflow

1. Inspect the current code, the relevant domain documentation, and the complete affected flow.
2. Verify the endpoint and DTO contract in the NestJS API.
3. Search for reusable components, hooks, types, and utilities.
4. Implement the smallest cohesive change with loading, empty, success, error, and permission states.
5. Add or update Playwright tests (`e2e/`) and documentation.
6. Run the mandatory local checks in [Verification](#verification--mandatory-local-checks-before-pushing) (unit tests, TypeCheck, lint, and Prettier) and inspect the final diff. Never push relying on CI to discover a failure you could have caught locally.
7. E-mail notifications and E2E: **every E2E run starts with ALL e-mail dispatch flags turned off** (`email_*` and legacy `email-*`, none left out, even the ones already off) — this is done once by the Playwright `setup` project (`e2e/live/support/email-flags.setup.ts`), which `live-api`, `live-ui`, and `live-ui-mobile` depend on; never remove it or add a project that skips it. A test that proves an e-mail turns on ONLY that case's flag in its own `beforeAll` and restores it in `afterAll`. When a frontend feature triggers an e-mail (new notification type), the flag must already exist in the API (one flag per notification type, created with the notification) and be listed in the admin feature-flag screen; do not hardcode e-mail behavior in the UI.

8. E2E data ("massa"): every scenario does the full CRUD of its feature and proves there is **no orphan media in S3** (no object without a row, no row without an object); and **every run leaves 5 to 10 new records per feature** (`massCount()` in `e2e/live/support/keep-data.ts`, created through the UI when the screen exists), which accumulate run after run. Scenario data is not cleaned up by default (`E2E_CLEANUP=1` enables cleanup); never assume an empty database or fixed global totals. All E2E hit the real API; only LLM-based ones are mocked. See `e2e/live/README.md` ("Regra de massa do E2E").

When existing code conflicts with the canonical guide, do not spread the inconsistency and do not perform an unrelated mass refactor. Apply the standard within scope and report remaining debt.

## Verification — mandatory local checks before pushing

**Rule (Rodolfo, 2026-12-25): after every change, before committing/pushing or updating a PR, run all four checks locally** — unit tests, TypeCheck, lint, and Prettier. These are the same checks CI runs as separate workflows (`.github/workflows/unit-tests.yml`, `typecheck.yml`, `lint.yml`, `prettier.yml`); running them locally first is what keeps the workflows from going red because of your change. Do not skip one because the change "looks small", and do not push relying on CI to find out.

```bash
NODE_OPTIONS='--max-old-space-size=2048' npm run test:unit    # vitest run --maxWorkers=2
NODE_OPTIONS='--max-old-space-size=2048' npm run type-check   # tsc --noEmit
NODE_OPTIONS='--max-old-space-size=2048' npm run lint         # eslint . --ext .js,.jsx,.ts,.tsx
npm run format:check                                          # prettier --check "src/**/*.{js,jsx,ts,tsx,css,json}"
```

- If `format:check` fails on files you touched, fix only those files (`npx prettier --write <changed-files>`) and re-run the check. Never run `npm run format` over the whole `src/` as part of an unrelated change — mass formatting is a separate, explicitly requested PR.
- Additional checks proportional to the change still apply when relevant: `npm run check:test-ids`, `npm run build` (its `prebuild` re-runs the type-check), and `npm run test:e2e` (Playwright real-browser flows; needs app & API running locally).

### Former pre-existing reds — resolved 2026-12-25 (PR #28), keep them green

Both checks that used to be red before any change are now green; "all green" is attainable and expected:

- **Scenario matrix** (`npm run check:scenarios:studio`, separate job in the Unit Tests workflow): was red since 2026-12-05 because, without the sibling API repo (CI), the gate deleted the 149 API-integration scenario IDs from the matrices and then flagged the 87 app tests citing them as unknown. Fixed in the gate (skipped IDs are remembered, not "unknown"; ghost IDs still fail, and with the API repo present coverage is still required). Note the report still shows e.g. media-upload 30/77 and ideas-section 64/65 in CI — those units are not the required one (`content-studio`, 123/123 in CI) and their remaining IDs are covered by tests in the API repo (locally, with `../orfanatonib-api` present, every unit reports 100%).
- **Prettier** (`npm run format:check`): was failing on 1,224 never-formatted `src/` files; the whole `src/` was formatted in one explicitly requested mass-format commit, so the check now passes. Keep touched files formatted.

If a check is red, verify whether your change introduced it, and say so explicitly in the PR description/comment — never report a red as green, and never hide a new failure behind a pre-existing one.

A change is incomplete if it introduces a new failure in unit tests, type-check, lint, Prettier (on touched files), or build.
