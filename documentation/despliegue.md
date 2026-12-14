# Despliegue

Guía para publicar SIGIM en un servidor municipal.

## Requisitos

- Node.js 24 y npm.
- PostgreSQL 16 con PostGIS 3.4 (en el servidor o vía `docker compose up -d` con el `docker-compose.yml` del repositorio).
- Un proxy inverso con HTTPS (nginx, Caddy) para publicar la API y el frontend.

## Variables de entorno

Backend (`backend/.env`, ver `.env.example`):

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `DATABASE_URL` | sí | Cadena de conexión de PostgreSQL. |
| `JWT_SECRET` | sí | Secreto largo y aleatorio; **no** usar el valor de desarrollo. |
| `JWT_EXPIRES_IN` | no | Duración del token (por defecto `8h`). |
| `PORT` | no | Puerto de la API (por defecto 3000). |
| `CORS_ORIGIN` | sí en producción | Origen(es) permitidos del frontend, separados por coma. |
| `UPLOAD_DIR` | no | Carpeta privada de evidencias (por defecto `uploads`). |
| `GEOCODING_URL` / `GEOCODING_USER_AGENT` | no | Proveedor de geocodificación inversa. |

Frontend (`frontend/.env`, ver `.env.example`): `VITE_API_URL` apuntando a la API pública, por ejemplo `https://incidencias.orellana.gob.ec/api/v1`.

## Base de datos

```bash
docker compose up -d        # o un PostgreSQL/PostGIS institucional
cd backend
npm ci
npm run db:deploy           # aplica todas las migraciones
npm run db:seed            # roles, permisos, catálogos, admin y configuración inicial
```

En producción no ejecutar `db:seed:demo` (crea incidencias de demostración).

## Backend

```bash
cd backend
npm ci
npx prisma generate
npm run build
npm run start:prod         # node dist/main.js
```

Recomendado: mantenerlo con un gestor de procesos (systemd, pm2) y exponerlo solo detrás del proxy inverso.

## Frontend

```bash
cd frontend
npm ci
npm run build              # genera dist/
```

Servir `dist/` con nginx. Como es una SPA, configurar fallback a `index.html`:

```nginx
location / {
  try_files $uri $uri/ /index.html;
}
location /api/ {
  proxy_pass http://127.0.0.1:3000;
}
```

## Seguridad y operación

- Cambiar `JWT_SECRET`, credenciales de PostgreSQL y la contraseña del usuario administrador inicial.
- Publicar solo por HTTPS; restringir Swagger (`/docs`) en el proxy si no es público.
- Límite de peticiones activo en la API (120/min global; 10/min en login y reporte del presidente de barrio; 30/min en geocodificación).
- Evidencias y datos personales nunca se sirven estáticamente: quedan en `UPLOAD_DIR` y se acceden por endpoint con JWT.
- `UPLOAD_DIR` debe vivir en un volumen persistente (y respaldarse): si el contenedor/proceso se recrea sin volumen, se pierden las fotografías.
- Respaldos: `pg_dump` de la base + copia de `UPLOAD_DIR`.
- Verificación posterior al despliegue: `GET /api/v1/health`, inicio de sesión de un usuario y carga de un reporte de prueba desde el portal del presidente.
