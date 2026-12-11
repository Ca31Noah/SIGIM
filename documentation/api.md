# API

Base: `http://localhost:3000/api/v1` · Documentación interactiva (Swagger): `http://localhost:3000/docs`

Todas las respuestas de colección usan el sobre `{ "data": ... }`. Los errores se normalizan en un solo formato:

```json
{
  "statusCode": 400,
  "message": ["..."],
  "error": "Bad Request",
  "path": "/api/v1/...",
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

## Endpoints implementados (Fase 1)

### Salud

`GET /health`

```json
{ "status": "ok", "service": "sigim-api", "timestamp": "...", "uptimeSeconds": 12 }
```

### Dashboard

`GET /dashboard/summary`

Parámetros opcionales (query):

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `from` | fecha ISO | Inicio del rango |
| `to` | fecha ISO | Fin del rango (inclusive) |
| `categoryId` | uuid | Filtra por categoría |
| `status` | enum | `PENDIENTE`, `EN_PROCESO`, `ATENDIDA`, `RECHAZADA` |
| `departmentId` | uuid | Filtra por dependencia |

Respuesta (`data`): `total`, `pending`, `inProgress`, `attended`, `byPriority` (P1–P4), `monthly` (últimos 6 meses con comparación contra los 6 previos), `byCategory`, `recentIncidents`.

La prioridad considerada es `COALESCE(validatedPriority, suggestedPriority)`.

### Categorías

`GET /categories?active=true` → `{ data: [{ id, name, color, icon, active }] }`

### Dependencias

`GET /departments?active=true` → `{ data: [{ id, name, active }] }`

## Endpoints Fase 2 · Administración

Autenticación (`/auth`): `POST /login` (correo + contraseña → JWT), `GET /profile` (usuario autenticado con permisos).

Usuarios y roles: `GET/POST /users`, `GET/PATCH /users/:id`, `PATCH /users/:id/status`, `GET /roles` (requieren permiso `users:manage`).

Categorías: `GET /categories` (público), `POST /categories`, `PATCH /categories/:id`, `PATCH /categories/:id/status` (`categories:manage`).

Dependencias: `GET /departments` (público), `POST /departments`, `PATCH /departments/:id`, `PATCH /departments/:id/status` (`departments:manage`), `GET /departments/:id/officials` (`incidents:assign`).

Incidencias: `GET /incidents` (búsqueda, estado, prioridad, categoría, dependencia, fechas, paginación), `GET /incidents/:id` (detalle con historial, asignaciones, evidencias y evaluaciones), `POST /incidents`, `PATCH /incidents/:id`, `PATCH /incidents/:id/status`, `PATCH /incidents/:id/priority` (aprobar/modificar con justificación), `PATCH /incidents/:id/assignment` (asignación manual de dependencia y funcionario). Todas protegidas con JWT y permisos RBAC.

## Próximas fases

`/citizen-reports` (portal público), motor de prioridades, `/map`, `/reports`, `/notifications` (ver `documentation/fases.md`).
