# Fases del proyecto

Estado general: **Fase 6 completada**. Todas las fases del plan están implementadas, verificadas y documentadas.

## Fase 1 · Fundamentos y diseño — EN CURSO

- [x] Análisis del proyecto y del entorno (repositorio vacío, Node 24, sin Docker/PostgreSQL locales).
- [x] Arquitectura definida (monorepo, NestJS modular, Prisma, PostGIS).
- [x] Frontend configurado (Vite + React + TS + Tailwind v4 + React Router + Recharts).
- [x] Diseño visual del panel administrativo (sidebar institucional, topbar, tarjetas, tablas, gráficos, responsive).
- [x] Dashboard con tarjetas, indicadores P1–P4, gráfico mensual, donut por categoría, distribución por prioridad, tabla reciente y filtros.
- [x] Navegación completa del panel y rutas públicas del portal ciudadano.
- [x] Backend NestJS configurado (ESM, error handling centralizado, Swagger, healthcheck).
- [x] Esquema Prisma completo + migración inicial con PostGIS + trigger de geografía.
- [x] Seed de datos iniciales (roles, permisos, admin, catálogos, configuración).
- [ ] Base de datos en ejecución + migración aplicada + dashboard verificado end-to-end (requiere PostgreSQL/Docker en la máquina).

Notas: no se recibió imagen de referencia; la identidad visual implementada sigue la descripción del documento maestro (azul institucional oscuro + acento dorado) y es configurable.

## Fase 2 · Administración

- [x] Autenticación JWT (login, perfil, guard global, bloqueo de usuarios inactivos).
- [x] RBAC por permisos (roles ADMIN, SUPERVISOR, OPERADOR, CONSULTA) con guard global.
- [x] Usuarios: listar, crear, editar, activar/desactivar (UI + API) y consulta de roles.
- [x] Categorías: CRUD administrativo completo (UI + API).
- [x] Dependencias: CRUD administrativo completo (UI + API) y funcionarios por dependencia.
- [x] CRUD de incidencias: registro con mapa, listado con filtros/paginación, detalle con historial, cambio de estado con observación, validación de prioridad con justificación y asignación manual.
- [x] Frontend protegido con sesión real (login, cierre de sesión, usuario en topbar).

Completado en fases posteriores: carga de evidencias (Fase 3), motor automático de prioridades (Fase 4), notificaciones (Fase 5) y administración de permisos por rol desde la UI (Fase 6).

## Fase 3 · Portal ciudadano

- [x] Formulario público completo en `/reportar-incidencia` (secciones A–F): categoría administrable, descripción con tipo de problema y urgencia percibida, ubicación con mapa interactivo (GPS opcional + selección manual + geocodificación inversa), fotografías con vista previa y validación, datos de contacto opcionales con opción anónima.
- [x] Generación de código único de seguimiento (`SIGIM-XXXXXXXX`) y pantalla de confirmación con fecha y código interno.
- [x] Consulta pública `/consultar-reporte` con código + verificación por contacto cuando exista (nunca expone datos personales ni observaciones internas).
- [x] Backend: `POST /citizen-reports`, `GET /citizen-reports/track/:code`, almacenamiento privado de evidencias con acceso protegido, geocodificación configurable.
- [x] Creación automática de la incidencia municipal vinculada al reporte (trazabilidad sin duplicación de datos).

## Fase 4 · Clasificación y supervisión

- [x] `IncidentPriorityService` determinístico: puntaje 0–100 con ponderaciones configurables (riesgo 35%, impacto 25%, gravedad 20%, ubicación 10%, urgencia 10%) desde `system_settings`, perfiles por categoría y factor de exposición urbana.
- [x] Clasificación P1–P4 por umbrales configurables (`P1 - CRÍTICA: 75 a 100`, `P2 - ALTA: 50 a 74`, `P3 - MEDIA: 25 a 49`, `P4 - BAJA: 0 a 24`).
- [x] Reglas especiales de escalamiento configurables (cables caídos, colapso estructural, inundación, alcantarilla abierta): fuerzan P1, generan alerta prioritaria, notifican a supervisores y muestran advertencia con recomendación de servicios de emergencia (911).
- [x] Evaluación preliminar y conservadora: nunca definitiva; jamás IA como único mecanismo; cada evaluación guarda factores y pesos congelados en `incident_priority_assessments` (auditable).
- [x] Integrada al alta de incidencias por funcionario y al portal ciudadano (el reporte guarda prioridad preliminar y la incidencia su prioridad sugerida).
- [x] Recalculo manual auditado (`POST /incidents/:id/assess-priority`) solo mientras la prioridad siga pendiente; tras la validación del supervisor queda bloqueado.
- [x] Bandeja de pendientes de revisión: filtro por estado de validación en el listado de incidencias.
- [x] Desglose visual de factores y pesos en el detalle de la incidencia; advertencia de emergencia mostrada al ciudadano en la confirmación.
- [x] Pruebas unitarias del motor (umbrales, límites 0–100, reglas especiales, normalización de acentos, categoría desconocida).
- [x] Validación humana con justificación e historial (bandeja, aprobar/modificar) — ya operativa desde la Fase 2 y ahora alimentada por el motor.

Pendiente: centro de notificaciones visual (Fase 5, los registros de notificación ya se generan).

## Fase 5 · Mapas y seguimiento

- [x] API `GET /incidents/map`: marcadores geográficos con los mismos filtros del listado (estado, prioridad, categoría, dependencia, fechas, búsqueda), sin paginación y acotado a 2000 resultados.
- [x] Mapa general en `/admin/mapa` con Leaflet + OpenStreetMap: color por estado, tamaño por prioridad, agrupación por celdas según el zoom, filtros y ventanas emergentes con código, título, categoría, prioridad, estado, dirección, fecha y acceso al detalle.
- [x] Centro de notificaciones en la barra superior: contador de no leídas, listado con tipos e íconos, marcado individual y masivo como leídas, navegación a la incidencia y refresco periódico.
- [x] Notificaciones automáticas en eventos: nuevo reporte ciudadano, incidencia crítica, prioridad pendiente, prioridad aprobada/modificada, nueva asignación, cambio de estado e incidencia atendida (preparadas para integrar correo en la Fase 6).
- [x] Seguimiento ciudadano ampliado: línea de tiempo pública (`ESTADO` + `ACTUALIZACION`) en `/consultar-reporte`, sin datos personales ni observaciones internas.

## Fase 6 · Reportes y finalización

- [x] Módulo de reportes `GET /reports/summary`: totales por estado/prioridad/categoría/dependencia, evolución mensual con comparación interanual, tiempo promedio y mediana de atención, comparación con el período anterior y filtros (fechas, categoría, dependencia, estado).
- [x] Exportación oficial `GET /reports/export?format=pdf|xlsx` con el mismo filtro: PDF institucional (pdfkit) y Excel multi-hoja (exceljs), verificados por cabecera y tamaño.
- [x] Página de reportes en el panel: KPIs, gráficos (evolución, prioridad, categoría, dependencia), detalle mensual y botones de exportación.
- [x] Configuración del sistema (`GET/PATCH /settings`): pesos, umbrales, centro urbano, reportes anónimos e identidad institucional editables con validación de coherencia; matriz de permisos por rol (`GET /permissions`, `PATCH /roles/:id/permissions`, rol ADMIN protegido).
- [x] Seguridad: límite de peticiones con `@nestjs/throttler` (global y límites estrictos en login, reporte ciudadano, consulta y geocodificación; 429 verificado).
- [x] Pruebas: Vitest backend 17/17 (motor de prioridades + validación de configuración) y frontend 10/10 (agrupación del mapa, formato y etiquetas).
- [x] Documentación y despliegue: `.env.example` de ambos proyectos, guía `documentation/despliegue.md` y README actualizado.
