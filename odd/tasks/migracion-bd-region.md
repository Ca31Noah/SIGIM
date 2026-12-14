# Migración BD Supabase: us-west-2 (Oregon) → sa-east-1 (São Paulo)

Operación de datos local · sin commits (backend/.env está gitignored) · Runner: psql/pg_dump/pg_restore 17 vía Docker (`postgres:17`)

## Specs

- S1: Migrar los datos existentes del proyecto Supabase de Oregon (`us-west-2`, ref `lpvue…`) al proyecto de São Paulo (`sa-east-1`, ref `sdrfoieuadtpvnzufnqy`). Requisito del usuario, verbatim: "quiero migrar los datos existente en oregon y la contraseña de la bd es la misma" y "estoy haciendo un cambio de region la de oregon es muy lenta". Aceptación: count(*) igual en todas las tablas de `public` viejo vs nuevo, y `prisma migrate status` al día contra la base nueva.
- S2: `backend/.env` (`DATABASE_URL` pooler 6543, `DIRECT_URL` 5432) apunta a São Paulo. Hecho.
- S3: Las credenciales viven solo en `backend/.env`. Nunca en este documento, en Engram, en commits ni en archivos versionados.
- S4: Sin escrituras a la base de Oregon durante el dump (servidor de desarrollo detenido), para que el dump sea consistente.
- S5: Extensiones: en la base nueva `postgis` ya existe en `public` (PG 17.12 en ambos lados); el restore no debe romper por eso.
- S6: No-goal: los archivos de `backend/uploads` no están en la BD; no se migran.

## Tasks

- T1 [S2] Actualizar `backend/.env` al host/ref de São Paulo. Estado: hecho (verificado por grep de `sa-east-1`).
- T2 [S5] Verificar tooling y versión de servidores. Estado: hecho. Evidencia: ambos `PostgreSQL 17.12`; imagen local 16 insuficiente → se usa `postgres:17`; base nueva sin tablas de app (solo objetos de postgis en `public`).
- T3 [S4] Detener escrituras a la base vieja (servidor dev). Estado: hecho. Evidencia: no había servidor de la app corriendo (los `node.exe` activos eran codegraph).
- T4 [S1] `pg_dump --no-owner --no-acl --schema=public -Fc` desde Oregon. Estado: hecho. Evidencia: `sigim.dump` 74.258 bytes, exit 0.
- T5 [S1] `pg_restore --no-owner --no-acl --single-transaction --exit-on-error` hacia São Paulo. Estado: hecho. Evidencia: exit 0 tras filtrar del TOC `SCHEMA - public` y `FUNCTION public rls_auto_enable` (objetos propios de Supabase ya presentes en la base nueva).
- T6 [S1] Verificar: counts por tabla (viejo vs nuevo), secuencias, `prisma migrate status`. Estado: hecho. Evidencia: 18/18 tablas con count(*) idéntico; sin secuencias en ninguna base (IDs uuid/cuid); `prisma migrate status` → "Database schema is up to date!" contra `aws-0-sa-east-1.pooler.supabase.com:5432`.
- T7 [S3] Rotar la contraseña en Supabase (la del chat) y actualizar `.env` si cambia. Estado: pendiente (acción del usuario en el dashboard) + actualizar env del despliegue si aplica.
- T8 [S1] Smoke test de la app contra la base nueva. Estado: hecho. Evidencia: backend en :3000 con todas las rutas mapeadas y `/docs` 200; frontend Vite en :5173 (200); `POST /api/v1/auth/login` con el admin seed → 200 con JWT y usuario ADMIN, prueba de punta a punta contra São Paulo.

## Log

- L1 (usuario): "Quiero cambiar de region de mi bd: postgresql://postgres.sdrfoieuadtpvnzufnqy:...@aws-0-sa-east-1.pooler.supabase.com:5432/postgres a esta" / "estoy haciendo un cambio de region la de oregon es muy lenta" / "quiero migrar los datos existente en oregon y la contraseña de la bd es la misma".
- L2: Estado inicial real encontrado en `backend/.env`: proyecto `lpvue…` en `us-west-2`. Las dos URLs pegadas por el usuario eran idénticas (mismo host sa-east-1); se aclaró y confirmó el destino.
- L3: Largo de la contraseña: va percent-encoded en la URL (`%40%40`).
- L4: Prisma usa `DATABASE_URL` (pgbouncer, 6543) y `DIRECT_URL` (5432). pg_dump/pg_restore usan la 5432 directa.
