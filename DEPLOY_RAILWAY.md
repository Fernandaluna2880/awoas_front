# Despliegue de GeoTour en Railway (frontend + backend)

Guía paso a paso para publicar los dos repositorios en Railway usando GitHub:

- Frontend: `Fernandaluna2880/awoas_front`
- Backend: `Fernandaluna2880/awoas_back`

## Arquitectura

```
Navegador
   │
   ▼
Frontend (nginx en Railway)
   ├── /                → React (SPA)
   ├── /api/v1/...      → proxy → Backend (Spring Boot)
   └── /uploads/...     → proxy → Backend (imágenes)
                               │
                               ▼
                        PostgreSQL (Railway)
```

El frontend usa `VITE_API_URL=/api/v1` (mismo origen) y nginx reenvía a la URL del
backend indicada en la variable `BACKEND_URL`. Así **no hay problemas de CORS** y la
URL del backend se puede cambiar sin recompilar.

---

## 1. Subir los cambios a GitHub

Desde cada repositorio:

```bash
cd awoas_front
git add .
git commit -m "chore: configuracion de despliegue en Railway"
git push origin main

cd ../awoas_back
git add .
git commit -m "chore: configuracion de despliegue en Railway"
git push origin main
```

Railway redepliega automáticamente en cada `push` a la rama conectada.

---

## 2. Crear el proyecto y la base de datos

1. Entra a <https://railway.app> e inicia sesión con GitHub.
2. **New Project → Empty Project**.
3. **New → Database → Add PostgreSQL**. Se crea el servicio `Postgres`.
4. Mantén el proyecto en el mismo *environment* (por defecto `production`).

> Guarda el nombre exacto del servicio (`Postgres`). Se usa en la referencia
> `${{ Postgres.DATABASE_URL }}`. Si esa referencia no resuelve, copia el valor
> literal de `DATABASE_URL` del servicio Postgres y pégalo en el backend.

---

## 3. Desplegar el backend

1. **New → GitHub Repo → `awoas_back`**. Railway detecta el `Dockerfile`.
2. En **Settings → Networking → Generate Domain**, genera el dominio público.
   Cópialo. En este proyecto es: `https://awoasback-production.up.railway.app`.
3. En **Variables → Raw Editor**, pega y ajusta:

```env
SPRING_PROFILES_ACTIVE=prod

# Base de datos (referencias al servicio Postgres de Railway)
DATABASE_URL=postgresql://postgres:TU_PASSWORD@postgres.railway.internal:5432/railway

# En el PRIMER despliegue la BD está vacía: crear/actualizar esquema.
# (prod usa validate/never por defecto; estos overrides permiten inicializar)
SPRING_JPA_HIBERNATE_DDL_AUTO=update
SPRING_SQL_INIT_MODE=always

# Seguridad: genera DOS valores con `openssl rand -hex 32` y pégalos aquí.
# Debe ser hexadecimal (0-9, a-f). NO pegues el comando ni los signos < >.
JWT_SECRET_KEY=REEMPLAZA_CON_64_CARACTERES_HEX
JWT_EXPIRATION_MS=86400000
TWO_FACTOR_ISSUER=GeoTour
TWO_FACTOR_ENCRYPTION_KEY=REEMPLAZA_CON_64_CARACTERES_HEX
TWO_FACTOR_CHALLENGE_MS=300000
TWO_FACTOR_RECOVERY_CODES=8

# Clima (opcional; sin clave la app funciona sin datos de clima)
OPENWEATHER_API_KEY=
OPENWEATHER_BASE_URL=https://api.openweathermap.org/data/2.5
CLIMA_CACHE_TTL_MINUTES=30

# CORS: coloca aquí el dominio del FRONTEND (paso 4)
CORS_ALLOWED_ORIGINS=https://PENDIENTE.up.railway.app

# Usuarios iniciales sembrados por DataSeeder (cámbialos si quieres)
ADMIN_EMAIL=admin@geotour.mx
ADMIN_PASSWORD=Admin123!
USER_EMAIL=usuario@geotour.mx
USER_PASSWORD=User123!

# Imágenes subidas (persistencia con volumen, ver paso 5)
UPLOADS_DIR=/data/uploads/destinos

# Swagger
OPENAPI_SERVER_URL=https://awoasback-production.up.railway.app
OPENAPI_SERVER_DESCRIPTION=Servidor de producción
```

> ⚠️ **JWT_SECRET_KEY y TWO_FACTOR_ENCRYPTION_KEY:** ejecuta `openssl rand -hex 32`
> y pega **solo la salida** (64 caracteres `0-9a-f`). Si pegas el texto
> `<openssl rand -hex 32>` con los signos `< >`, la app falla con
> `NumberFormatException: not a hexadecimal digit: "<"`.

> **Importante:** `SPRING_JPA_HIBERNATE_DDL_AUTO=update` y
> `SPRING_SQL_INIT_MODE=always` son necesarios en el primer arranque porque la base
> de datos de Railway nace vacía. Los scripts `schema.sql` y `data.sql` son
> idempotentes, así que es seguro dejarlos activos.

4. Espera a que el deploy termine y verifica:
   - `https://awoasback-production.up.railway.app/v3/api-docs`
   - `https://awoasback-production.up.railway.app/swagger-ui.html`

---

## 4. Desplegar el frontend

1. En el mismo proyecto: **New → GitHub Repo → `awoas_front`**.
2. **Settings → Networking → Generate Domain**. Cópialo, por ejemplo:
   `https://awoas-front-production.up.railway.app`.
3. En **Variables** agrega:

```env
# URL pública del backend, SIN barra final
BACKEND_URL=https://awoas-back-production.up.railway.app
```

> No necesitas definir `VITE_API_URL`: el `Dockerfile` compila la app con
> `VITE_API_URL=/api/v1` y nginx hace el proxy usando `BACKEND_URL`.

---

## 5. Conectar ambas URLs

1. Vuelve al servicio **backend → Variables** y actualiza:
   - `CORS_ALLOWED_ORIGINS=https://TU-FRONTEND.up.railway.app`
   - `OPENAPI_SERVER_URL=https://awoasback-production.up.railway.app`
2. Selecciona **Deploy → Redeploy** en el backend.
3. (Opcional, recomendado) Persistencia de imágenes:
   - Backend → **Settings → Volumes → Add Volume**.
   - Mount path: `/data`
   - La variable `UPLOADS_DIR=/data/uploads/destinos` ya apunta ahí.
   - Sin volumen, las imágenes se pierden en cada redeploy.

---

## 6. Verificación

| Prueba | URL esperada |
| --- | --- |
| Frontend | `https://TU-FRONTEND.up.railway.app` |
| API docs | `https://awoasback-production.up.railway.app/v3/api-docs` |
| Swagger | `https://awoasback-production.up.railway.app/swagger-ui.html` |
| Health indirecto | `https://TU-FRONTEND.up.railway.app/api/v1/destinos` |

En el navegador, el frontend debe cargar destinos y permitir login con
`admin@geotour.mx` / `Admin123!` (o las credenciales que hayas configurado).

---

## 7. Notas y problemas comunes

- **El backend reinicia en bucle:** revisa los logs. Casi siempre es la conexión a
  PostgreSQL (referencias `${{Postgres.*}}` mal escritas) o falta
  `SPRING_JPA_HIBERNATE_DDL_AUTO=update` / `SPRING_SQL_INIT_MODE=always` en el
  primer arranque.
- **Error 502 en `/api`:** `BACKEND_URL` incorrecta, con barra final o el backend
  aún no está arriba. Corrige la variable y redeploya el frontend.
- **CORS bloqueado:** el navegador no debería llamar directo al backend (todo pasa
  por el proxy), pero si usas el backend desde otro origen, agrega ese origen a
  `CORS_ALLOWED_ORIGINS` (separados por coma).
- **No se ven las imágenes subidas:** configura el volumen `/data` en el backend.
- **Cambió el dominio del backend:** actualiza `BACKEND_URL` en el frontend y
  redeploya; no hace falta recompilar a mano.
- **Secretos:** no subas `.env` a GitHub (ya está en `.gitignore`). Usa las
  variables de Railway.
- **Puerto:** Railway inyecta `PORT`; `application.yml` ya lo lee
  (`${PORT:${SERVER_PORT:8080}}`).
- **Actualizaciones:** cada `git push` a `main` redepliega el servicio conectado.
