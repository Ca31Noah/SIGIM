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

Incidencias: `GET /incidents` (búsqueda, estado, prioridad, **validationStatus**, categoría, dependencia, fechas, paginación), `GET /incidents/:id` (detalle con historial, asignaciones, evidencias y evaluaciones de prioridad), `POST /incidents`, `PATCH /incidents/:id`, `PATCH /incidents/:id/status`, `PATCH /incidents/:id/priority` (aprobar/modificar con justificación), `PATCH /incidents/:id/assignment` (asignación manual de dependencia y funcionario), `POST /incidents/:id/assess-priority` (recalcular prioridad sugerida mientras esté pendiente). Todas protegidas con JWT y permisos RBAC.

## Motor de prioridades (Fase 4)

Toda incidencia recibe una evaluación preliminar al crearse (funcionario o reporte ciudadano):

- Puntaje 0–100 = Σ (factor × ponderación) con factores de riesgo, impacto, gravedad, ubicación y urgencia.
- Umbrales: P1 ≥ 75, P2 ≥ 50, P3 ≥ 25, P4 < 25 (valores iniciales, configurables en `system_settings`).
- Reglas especiales por palabras clave: escalan como mínimo a P1 y generan notificación `INCIDENCIA_CRITICA`.
- Nunca es definitiva: un supervisor la aprueba o modifica con justificación; el historial conserva la clasificación original, los factores y los pesos de cada evaluación.

## Endpoints Fase 3 · Portal ciudadano

- `POST /citizen-reports` (público, `multipart/form-data`): reporte ciudadano anónimo u opcional con hasta 5 fotografías (JPEG/PNG/WebP, 5 MB). Campos: `title`, `description`, `categoryId`, `latitude`, `longitude`, `address?`, `problemType?`, `perceivedUrgency?` (1–5), `isAnonymous?`, `reporterName?`, `reporterEmail?`, `reporterPhone?`, `photos[]`. Crea el reporte y su incidencia municipal vinculada (`originReport`), sin duplicar datos. Devuelve `trackingCode`, `incidentCode`, `createdAt`.
- `GET /citizen-reports/track/:trackingCode` (público): consulta pública. Requiere `email` o `phone` cuando el reporte dejó datos de contacto; los reportes anónimos se consultan solo con el código. Nunca devuelve datos personales ni observaciones internas.
- `GET /geocoding/reverse?lat&lng` (público): dirección aproximada vía proveedor configurable (`GEOCODING_URL`, por defecto Nominatim/OSM).
- `GET /incidents/:id/evidence/:evidenceId/file` (protegido, `incidents:read`): visualiza una evidencia almacenada de forma privada (nunca servida estáticamente).

## Próximas fases

`/citizen-reports` (portal público), motor de prioridades, `/map`, `/reports`, `/notifications` (ver `documentation/fases.md`).
