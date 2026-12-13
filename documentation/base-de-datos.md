# Base de datos

PostgreSQL + PostGIS, modelada con Prisma (`backend/prisma/schema.prisma`). Migración inicial en `backend/prisma/migrations/0001_init`.

## Entidades

| Tabla | Propósito |
| --- | --- |
| `roles`, `permissions`, `role_permissions` | RBAC configurable (ADMIN, SUPERVISOR, OPERADOR, CONSULTA, PRESIDENTE_BARRIO) |
| `users` | Funcionarios con rol, dependencia y barrio (presidentes) |
| `barrios` | Catálogo de barrios (nombre único, estado) administrado por el ADMIN |
| `categories` | Catálogo de categorías de incidencia (color/icono/estado) |
| `departments` | Dependencias municipales |
| `incident_reports` | Reportes de presidentes de barrio (`trackingCode` único, barrio y reportante) |
| `incidents` | Caso municipal (código único, prioridades, estado, dependencia, responsable) |
| `incident_assignments` | Asignaciones manuales (dependencia, funcionario, autor, fecha) |
| `incident_evidence` | Fotografías/documentos ligados a un reporte o incidencia |
| `incident_priority_assessments` | Evaluaciones del motor de prioridades con factores y pesos (JSON) |
| `incident_history` | Auditoría general de cambios |
| `incident_status_history` | Cambios de estado (fecha, usuario, observación) |
| `incident_public_updates` | Actualizaciones visibles para el ciudadano |
| `notifications` | Notificaciones internas |
| `system_settings` | Configuración (ponderaciones, umbrales, identidad, políticas) |

## Relaciones clave

```
Category 1─n Incident
Department 1─n User · 1─n Incident · 1─n IncidentAssignment
User 1─n Incident (validatedBy / assignee / registeredBy)
IncidentReport 1─0..1 Incident   (incidentId único: conversión trazable)
Incident 1─n IncidentAssignment · Evidence · PriorityAssessment · History · StatusHistory · PublicUpdate
IncidentEvidence n─1 Report | Incident   (CHECK: exactamente uno de los dos)
```

## Convenciones

- IDs `uuid` de texto, `createdAt`/`updatedAt` en todas las tablas operativas.
- Enums nativos para prioridad (`P1..P4`), estado (`PENDIENTE, EN_PROCESO, ATENDIDA, RECHAZADA`), validación de prioridad (`PENDIENTE, APROBADA, MODIFICADA`), origen (`CIUDADANO, FUNCIONARIO`), estado de reporte (`RECIBIDO, CONVERTIDO, RECHAZADO`) y tipos de notificación.
- Índices en claves foráneas, estado, prioridades y fechas para las consultas del dashboard.
- `incidents.location geography(Point,4326)` con índice GIST y trigger de sincronización desde latitud/longitud.

## Datos iniciales (`npm run db:seed`)

Roles y permisos, usuario administrador (credenciales por variables `SEED_ADMIN_*`), 10 categorías, 9 dependencias y configuración base (ponderaciones 35/25/20/10/10, umbrales P1≥75, P2≥50, P3≥25, política de reportes anónimos, identidad institucional).

`npm run db:seed:demo` agrega incidencias de demostración marcadas `-DEMO` para desarrollo.
