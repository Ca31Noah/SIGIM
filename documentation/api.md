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

## Próximas fases

`/auth`, `/users`, `/incidents`, `/citizen-reports`, `/priority`, `/assignments`, `/reports`, `/notifications` (ver `documentation/fases.md`).
