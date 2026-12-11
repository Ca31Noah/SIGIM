# Arquitectura

## Visión general

Monorepo con tres piezas claramente separadas:

- **`frontend/`** · SPA React que agrupa dos experiencias: el panel administrativo (`/admin/*`) y el portal ciudadano público (`/reportar-incidencia`, `/consultar-reporte`).
- **`backend/`** · API REST NestJS organizada por módulos de dominio.
- **PostgreSQL + PostGIS** · única fuente de verdad de los datos, incluida la geografía.

```
[Navegador] ── React SPA ──HTTP──▶ [NestJS API /api/v1] ──Prisma──▶ [PostgreSQL + PostGIS]
```

## Decisiones de diseño

### Monolito modular en el backend
Cada dominio vive en `backend/src/modules/<dominio>` con su propio controller/service/dto. Los módulos de Fase 1 son `health`, `dashboard`, `categories` y `departments`; las fases siguientes agregan `auth`, `users`, `incidents`, `citizen-reports`, `priority`, `assignments`, `reports` y `notifications` sin tocar los existentes.

### Reporte ciudadano vs. incidencia
El modelo evita duplicar información:

- `incident_reports` guarda la entrada ciudadana tal como se recibió: código de seguimiento, descripción pública, ubicación, datos de contacto opcionales y evidencias.
- `incidents` es el caso municipal de trabajo: estado, prioridad sugerida/validada, dependencia, responsable, historial.
- `incident_reports.incidentId` (único y opcional) vincula el reporte con su incidencia al convertirlo, preservando la trazabilidad completa.

### Prioridad con validación humana
El motor de prioridades (`IncidentPriorityService`, Fase 4) calcula un puntaje 0–100 con ponderaciones configurables y guarda cada evaluación en `incident_priority_assessments` (factores y pesos congelados como JSON para auditoría). La prioridad calculada **nunca** es definitiva: un supervisor la aprueba o modifica con justificación obligatoria (`priority_validation_status`, `priority_validation_notes`, `validated_by`, `validated_at`). El historial completo vive en `incident_history` y `incident_status_history`.

### Asignación manual de dependencias
En esta versión la asignación de dependencia y funcionario es **siempre manual** por un supervisor; el sistema solo puede sugerir una dependencia según la categoría. Cada asignación registra autor y fecha en `incident_assignments`.

### PostGIS
La columna `incidents.location` es `geography(Point, 4326)` con índice GIST. Un trigger de base de datos la mantiene sincronizada desde `latitude`/`longitude`, de modo que Prisma escribe coordenadas simples y PostGIS queda consistente para consultas espaciales.

### Mapa general y notificaciones
El mapa usa un endpoint ligero (`GET /incidents/map`) que comparte exactamente el mismo `where` del listado (`buildWhere`) para que los filtros del mapa y de la tabla nunca diverjan. La agrupación de marcadores es por celdas geográficas calculadas a partir del zoom (≈70 px por celda), sin dependencias adicionales: los grupos cercanos se resumen y se separan al acercar. Las notificaciones son registros in-app por usuario (`notifications`), creados por el backend en los eventos del ciclo de vida de la incidencia y consultables solo por su destinatario autenticado; la integración por correo queda preparada para la Fase 6.

### Seguridad
- Hash de contraseñas con bcryptjs (costo 12).
- JWT + RBAC en Fase 2 (roles: ADMIN, SUPERVISOR, OPERADOR, CONSULTA).
- `helmet`, CORS restringido por entorno, `ValidationPipe` global con whitelist, filtro centralizado de errores.
- Evidencias con acceso restringido (nunca públicas) y validación de archivos (Fase 3).
- Límite de peticiones con `@nestjs/throttler` (global y límites estrictos en endpoints públicos, Fase 6).
- Sin credenciales en el código: todo por variables de entorno.

### Reportes y configuración
`ReportsService` calcula agregados con `Prisma.groupBy` y SQL parametrizado (mismo patrón de condiciones que `buildWhere`) y reutiliza el resumen para las exportaciones: PDF institucional con pdfkit y Excel multi-hoja con exceljs. La configuración del motor de prioridades vive en `system_settings` y se valida en el backend antes de persistirse (`validateSettingValue`), de modo que un cliente no pueda dejar el motor en un estado incoherente. Los permisos por rol se administran desde la UI, con el rol ADMIN protegido contra bloqueos accidentales.

## Notas del entorno de desarrollo

- Backend **ESM** (NestJS 12): imports relativos terminan en `.js`; no existe `__dirname`.
- Pruebas backend con **Vitest** (`*.spec.ts` junto al código).
- Frontend: Tailwind CSS v4 mediante `@tailwindcss/vite`; componentes UI propios al estilo shadcn/ui en `frontend/src/components/ui`.
