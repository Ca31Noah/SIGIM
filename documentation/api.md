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

## Endpoints · Portal presidencial de barrios

El portal ciudadano público fue reemplazado por un portal autenticado para presidentes de barrio (`PRESIDENTE_BARRIO`), cada uno asignado a un barrio:

- `POST /citizen-reports` (protegido, `presidential-reports:create`, `multipart/form-data`): reporte del presidente autenticado con hasta 5 fotografías (JPEG/PNG/WebP, 5 MB). Campos: `title`, `description`, `categoryId`, `latitude`, `longitude`, `address?`, `problemType?`, `perceivedUrgency?` (1–5), `photos[]`. El barrio y los datos del reportante se toman de la cuenta del presidente (nunca son anónimos). Crea el reporte y su incidencia municipal vinculada (`originReport`). Devuelve `trackingCode`, `incidentCode`, `createdAt`.
- `GET /citizen-reports/mine` (protegido, `presidential-reports:read`): reportes del barrio del presidente autenticado con estado de la incidencia vinculada, prioridad validada y dependencia responsable. Nunca devuelve reportes de otros barrios.
- `GET /barrios` (protegido, `barrios:manage`): catálogo de barrios con el presidente activo asignado.
- `POST /barrios`, `PATCH /barrios/:id`, `PATCH /barrios/:id/status` (protegido, `barrios:manage`): alta, edición y activación/desactivación de barrios.
- La asignación presidente↔barrio se hace en `POST/PATCH /users` (`barrioId`): un presidente requiere barrio y un barrio admite un solo presidente activo.
- `GET /geocoding/reverse?lat&lng` (público): dirección aproximada vía proveedor configurable (`GEOCODING_URL`, por defecto Nominatim/OSM).
- `GET /incidents/:id/evidence/:evidenceId/file` (protegido, `incidents:read`): visualiza una evidencia almacenada de forma privada (nunca servida estáticamente).

## Mapa y notificaciones (Fase 5)

- `GET /incidents/map` (protegido, `incidents:read`): marcadores para el mapa general. Acepta los mismos filtros que `GET /incidents` (`search`, `status`, `priority`, `validationStatus`, `categoryId`, `departmentId`, `from`, `to`) sin paginación y con un máximo de 2000 resultados. Devuelve `{ data: [{ id, code, title, status, suggestedPriority, validatedPriority, address, latitude, longitude, createdAt, category: { name, color }, department: { name } }] }`.
- `GET /notifications` (autenticado): notificaciones del usuario actual, más recientes primero. Parámetros `page`, `pageSize` (máx. 50) y `onlyUnread=true`. Devuelve `{ data: [...], meta: { total, unreadCount, page, pageSize } }`.
- `PATCH /notifications/:id/read` (autenticado): marca una notificación propia como leída (404 si pertenece a otro usuario).
- `PATCH /notifications/read-all` (autenticado): marca todas las notificaciones propias como leídas.

Las notificaciones se generan automáticamente en: nuevo reporte ciudadano, incidencia crítica, prioridad pendiente de validación, prioridad aprobada/modificada, nueva asignación, cambio de estado e incidencia atendida.

## Reportes, configuración y permisos (Fase 6)

- `GET /reports/summary` (protegido, `reports:read`): resumen estadístico. Filtros: `from`, `to`, `categoryId`, `departmentId`, `status`. Devuelve `total`, `resolved`, `pending`, `inProgress`, `rejected`, `averageAttentionHours`, `medianAttentionHours`, `byStatus`, `byPriority`, `byCategory`, `byDepartment`, `byMonth` (con comparación interanual), `comparison` (cuando se envían fechas) y `generatedAt`.
- `GET /reports/export?format=pdf|xlsx` (protegido, `reports:export`): descarga el reporte general con los mismos filtros. PDF institucional y Excel multi-hoja.
- `GET /settings` y `PATCH /settings/:key` (protegido, `settings:manage`): parámetros del sistema (`priority_weights`, `priority_thresholds`, `priority_urban_center`, `anonymous_reports_allowed`, `institution`, perfiles y reglas especiales). El backend valida coherencia: ponderaciones entre 0 y 1 que sumen 1, umbrales P1 > P2 > P3, coordenadas numéricas y `anonymous_reports_allowed.allowed` booleano.
- `GET /permissions` y `PATCH /roles/:id/permissions` (protegido, `users:manage`): matriz de permisos por rol. El rol ADMIN conserva acceso completo y no puede modificarse.
- Límite de peticiones: 120/min global; 10/min en login y reporte ciudadano; 30/min en consulta pública y geocodificación (HTTP 429 al excederse).

## Próximas fases

Todas las fases del plan están implementadas. Ver `documentation/fases.md` y `documentation/despliegue.md` para la puesta en producción.
