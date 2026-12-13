# Barrios y presidentes de barrio (portal presidencial)

Objective: replace the public citizen portal with an authenticated per-barrio presidential reporting portal; barrio catalog and president assignment managed by ADMIN.
Branch: feat/municipal-incident-system · Delivery: ask-on-risk (local work units; chained PRs if >400 authored lines when publishing) · Test runner: backend vitest (`cd backend && npm test`), frontend vitest (`cd frontend && npm test`)

## Specs

- **S1 Barrio catalog.** New `Barrio` entity (unique name, active flag). ADMIN manages it from the admin panel (list, create, edit, activate/deactivate) under permission `barrios:manage`.
- **S2 President role.** New role `PRESIDENTE_BARRIO`. A president user is assigned exactly one barrio (`User.barrioId`); one barrio has at most one active president (validated in the users service). ADMIN assigns/reassigns president↔barrio from user management (`users:manage`).
- **S3 Public portal removed.** Frontend routes `/reportar-incidencia` and `/consultar-reporte` no longer exist; backend public `POST /citizen-reports` and `GET /citizen-reports/track/:trackingCode` are removed. `/` redirects to `/admin` (login when unauthenticated).
- **S4 President creates reports.** Only an authenticated `PRESIDENTE_BARRIO` with an assigned barrio can create a report (permission `presidential-reports:create`). The report stores `barrioId` and `reportedById` (president); `isAnonymous` is always false and contact data comes from the president account.
- **S5 President sees own barrio.** `GET /citizen-reports/mine` (permission `presidential-reports:read`) lists the reports of the president's barrio with report status and linked incident status/priority. The president never sees other barrios' data.
- **S6 Municipal flow unchanged.** Priority engine, supervisor validation, assignment, statuses, dashboard, reports and map keep working for ADMIN/SUPERVISOR/OPERADOR/CONSULTA.
- **S7 Existing data preserved.** Legacy citizen reports remain in the DB (rows keep null barrio); no destructive migration.

## Tasks

- T1 [S1,S2] ✅ Prisma schema: `Barrio` model, `User.barrioId`, `IncidentReport.barrioId` + `reportedById`, relations/indexes; migration `20261213184821_barrios_presidentes`.
- T2 [S2] ✅ Seed: `PRESIDENTE_BARRIO` role + permissions (`barrios:manage`, `presidential-reports:create`, `presidential-reports:read`) and role assignments.
- T3 [S1] ✅ Backend barrios module: CRUD + list with `barrios:manage`, DTO validation, conflict handling.
- T4 [S2] ✅ Backend users/auth: `barrioId` in create/update DTOs, president requires barrio, one active president per barrio, barrio in public user select and login/profile payloads.
- T5 [S3,S4,S5] ✅ Backend citizen-reports: create restricted to `PRESIDENTE_BARRIO` (barrio+user attached, role enforced), `/mine` listing, public create/track endpoints removed.
- T6 [S1,S2] ✅ Frontend admin: Barrios page (CRUD table + dialog) + sidebar entry; Users page barrio column and president barrio select.
- T7 [S3,S4,S5] ✅ Frontend president portal: citizen pages/routes removed; president layout + `/presidente` and `/presidente/reportar`; role-scoped routing and login redirect by role.
- T8 [S3] ✅ Frontend services/types: barrios service, presidential reports service; public tracking/report service removed.
- T9 [S6] ✅ Verification: backend build + 19 tests, frontend build + 10 tests, API smoke test (admin creates barrio/president, president files report and lists it, admin POST → 403); docs updated (api.md, base-de-datos.md).

## Log

- L1 (2026-12-13): User request (Spanish, verbatim): "lo que sucede es que hay cierto cambios que quiero hacer por ejemplo el primer cambio es que el portal publico no es publico sino se va a basar para cada presidente de un barrio en especifico y solo esa persona va a realizar los reportes". Product decisions confirmed with the user: the citizen portal disappears (only presidents report); a president creates and views their own barrio's reports; barrios and president assignment are managed through admin CRUD.
- L2 (2026-12-13): Implemented all tasks. Smoke data left in dev DB: barrio "Central" with president `presidente.central@orellana.gob.ec` / `Presidente123!`. Verification evidence: backend `npm run build` exit 0, `npm test` 19/19; frontend `npm run build` exit 0, `npm test` 10/10; API smoke: report `SIGIM-HS7RPK8Z` (INC-2026-0041) visible in `/citizen-reports/mine` for the president, `POST /citizen-reports` as ADMIN → 403.

