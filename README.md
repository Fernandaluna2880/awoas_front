<p align="center">
  <img src="assets/logo.png" alt="Logo de GeoTour" width="96" />
</p>

# GeoTour — Frontend + API

![Vista previa de GeoTour](https://raw.githubusercontent.com/Fernandaluna2880/awoas_front/main/preview.png)

Este repositorio contiene el **cliente web** de GeoTour. La API REST vive en el proyecto hermano [`../awoas_back`](../awoas_back). Ambos forman una sola aplicación full-stack.

---

## 1. ¿Qué hace el proyecto?

GeoTour es una aplicación web para:

- **Explorar experiencias turísticas en México** (paseos en lancha, tours guiados, museos, etc.) con descripción breve, duración y filtros en tiempo real por texto, estado, categoría, precio y capacidad.
- **Ver cada destino en un mapa Leaflet** real, con búsqueda de lugares en México mediante Nominatim.
- **Consultar el clima actual** de cada destino (temperatura, sensación térmica, humedad, viento y descripción).
- **Registrarse e iniciar sesión** con autenticación JWT y **2FA opcional** mediante TOTP (Google Authenticator, Authy, etc.).
- **Reservar experiencias por turnos**, consultando `GET /destinos/{id}/disponibilidad?fecha=...` antes de elegir hora y número de asistentes. Si otra reserva del mismo día se traslapa con la duración de la experiencia, se muestra una notificación y se bloquea la reserva.
- **Gestionar reservas propias** (usuario) o **todas las reservas** (administrador) con cambio de estado vía `PATCH`. La cancelación del usuario requiere al menos 7 días de anticipación y devuelve el 70% del total pagado.
- **Publicar y leer reseñas** de destinos, con permisos por rol y una reseña por usuario/destino.
- **Administrar el catálogo** desde `/admin`: pestaña de destinos (experiencia, duración, coordenadas, horarios, imágenes) y pestaña de operación de reservas (métricas y filtros).

### Propósito

Es una práctica de arquitectura full-stack: un frontend React consuming una API Spring Boot con PostgreSQL, seguridad JWT, 2FA con TOTP y códigos de recuperación, roles, validación, cache, integración con un servicio externo de clima y documentación OpenAPI/Swagger.

---

## 2. Stack tecnológico

### Frontend

| Tecnología | Uso |
|---|---|
| React 18 | UI declarativa |
| Vite 5 | Servidor de desarrollo y build |
| React Router DOM 6 | Enrutamiento y rutas protegidas |
| Axios | Cliente HTTP |
| Leaflet + React Leaflet 4 | Mapas interactivos y selección de coordenadas |
| Tailwind CSS 3 | Estilos utilitarios |
| Lucide React | Iconos |
| PostCSS / Autoprefixer | Procesamiento de CSS |

### Backend

| Tecnología | Uso |
|---|---|
| Java 17 | Lenguaje |
| Spring Boot 3.3.5 | Framework principal |
| Spring MVC | Controladores REST |
| Spring Data JPA / Hibernate | Persistencia |
| Spring Security + JWT | Autenticación y autorización |
| Java-TOTP 1.7.1 | Generación y verificación de códigos TOTP y QR |
| Spring Validation | Validación de DTOs |
| PostgreSQL 16 | Base de datos |
| Caffeine | Cache del clima |
| WebClient | Integración con servicio de clima |
| Springdoc OpenAPI 2.6.0 | Swagger UI y contrato OpenAPI |
| Maven Wrapper | Build y dependencias |

### Servicio externo de clima

- Si existe `OPENWEATHER_API_KEY`, se usa **OpenWeatherMap**.
- Si no existe, se usa **Open-Meteo** (gratuito, sin API key) como fallback.
- El resultado se cachea 30 minutos por destino.

---

## 3. Arquitectura general

```mermaid
flowchart LR
    U[Usuario] --> F[React + Vite :5174]
    F -->|/api/v1/*| P[Proxy de Vite]
    P --> B[Spring Boot API :8081]
    B --> D[(PostgreSQL :5433)]
    B --> W[OpenWeather / Open-Meteo]
```

El navegador **no llama directamente al backend**: llama a rutas relativas `/api/v1/*` y Vite las redirige al puerto `8081`. Esto evita problemas de CORS en desarrollo y preview.

### Flujo de una petición

1. El usuario interactúa con una página de React.
2. La página llama a un método de `src/api/geotourApi.js`.
3. Ese método usa los adaptadores de `src/api/adapters.js` y la instancia de Axios de `src/api/axiosClient.js` (`client.js` solo lo re-exporta).
4. Axios adjunta el JWT guardado en LocalStorage.
5. Vite redirige `/api` (y `/uploads`) al backend.
6. El backend valida el token, ejecuta reglas de negocio en un servicio y persiste/consulta en PostgreSQL.
7. La respuesta vuelve como DTO JSON y se muestra en la UI.

---

## 4. Estructura de carpetas

```text
awoas_front/
├── index.html                  # HTML raíz, monta /src/main.jsx y el favicon
├── package.json                # dependencias y scripts npm
├── vite.config.js              # puerto, proxy /api y preview
├── tailwind.config.js          # tema, colores brand, animaciones
├── postcss.config.js           # Tailwind + Autoprefixer
├── .env.example                # plantilla de variables del frontend
├── public/
│   └── favicon.svg             # icono del sitio
└── src/
    ├── main.jsx                # entrada React: Router + AuthProvider
    ├── App.jsx                 # tabla de rutas
    ├── index.css               # Tailwind + componentes reutilizables
    ├── api/
    │   ├── client.js           # Axios, baseURL, interceptores JWT/401/403
    │   ├── geotourApi.js       # fachada de endpoints por dominio
    │   └── storage.js          # claves de sesión y challenge 2FA
    ├── context/
    │   └── AuthContext.jsx     # sesión, login/register/logout y flujo 2FA
    ├── pages/                  # pantallas
    ├── components/             # UI reutilizable
    └── utils/
        └── format.js           # moneda, fechas y errores de API

awoas_back/
├── pom.xml                     # dependencias y plugin Spring Boot
├── mvnw / mvnw.cmd             # Maven Wrapper
├── docker-compose.yml          # contenedor PostgreSQL + scripts SQL
├── .env.example                # variables del backend
├── docs/
│   ├── openapi.yaml            # contrato exportado
│   ├── U4-Practica-Documentacion-API.md
│   └── postman/                # colección y entornos
└── src/main/
    ├── java/com/geotour/api/
    │   ├── controller/         # endpoints REST
    │   ├── service/            # lógica de negocio
    │   ├── repository/         # acceso a datos
    │   ├── entity/             # modelos JPA
    │   ├── dto/                # contratos de entrada/salida
    │   ├── mapper/             # DtoMapper
    │   ├── security/           # JWT, filtros, manejadores
    │   ├── config/             # seguridad, CORS, cache, OpenAPI, seed
    │   └── exception/          # errores globales
    └── resources/
        ├── application.yml     # configuración base
        ├── application-dev.yml
        ├── application-prod.yml
        └── db/
            ├── schema.sql      # definición canónica del esquema
            └── data.sql        # datos de prueba idempotentes
```

---

## 5. Arquitectura del frontend

### Entrada y enrutamiento

- **`src/main.jsx`**: crea el root de React, envuelve la app en `BrowserRouter` y `AuthProvider`. Activa los flags futuros de React Router (`v7_startTransition`, `v7_relativeSplatPath`) para evitar warnings de migración.
- **`src/App.jsx`**: define las rutas.

| Ruta | Pantalla | Acceso |
|---|---|---|
| `/` y `/destinos` | Catálogo con búsqueda, filtros y orden | Público |
| `/destinos/:id` | Detalle con galería, mapa, clima, turnos y reseñas | Público |
| `/login` | Inicio de sesión | Público |
| `/register` | Registro de usuario | Público |
| `/verificar-2fa` | Segunda fase del login con código TOTP o recuperación | Público (con challenge) |
| `/seguridad` | Activar/desactivar 2FA y copiar códigos de recuperación | Autenticado |
| `/mis-reservas` | Reservas del usuario | `ROLE_USER` |
| `/admin` | Panel con pestañas: destinos y reservas | `ROLE_ADMIN` |
| `/admin?tab=destinos` | Alta/edición/eliminación de destinos con mapa e imágenes | `ROLE_ADMIN` |
| `/admin?tab=reservas` | Métricas, filtros, cambio de estado y eliminación | `ROLE_ADMIN` |
| `/admin/destinos`, `/admin/reservas` | Redirecciones a las pestañas del panel | `ROLE_ADMIN` |
| `*` | Página 404 | Público |

`src/components/Layout.jsx` aporta el `Navbar`, el `Outlet` y el `Footer`. `ProtectedRoute.jsx` redirige a `/login` si no hay sesión y a `/destinos` si el rol no coincide.

### Estado de autenticación

`src/context/AuthContext.jsx`:

- Lee la sesión desde LocalStorage (`geotour.auth`) y el desafío 2FA desde SessionStorage (`geotour.2fa.challenge`).
- Expone `session`, `token`, `usuario`/`user`, `rol`/`role`, `isAuthenticated`, `isAdmin`, `isUser`, `login`, `register`, `logout`, `twoFactorChallenge`, `requiresTwoFactor`, `verifyTwoFactor`, `setupTwoFactor`, `enableTwoFactor`, `disableTwoFactor`, `cancelTwoFactor`.
- Si `login()` recibe `requiresTwoFactor: true`, **no guarda sesión**: guarda el `challengeToken` y la UI navega a `/verificar-2fa`.
- `verifyTwoFactor(code)` envía el código con el challenge, guarda el JWT definitivo y borra el desafío.
- Escucha el evento `geotour:unauthorized` que dispara el interceptor de Axios cuando el backend responde `401`.
- Guarda el objeto `{ token, tokenType, expiresIn, usuario }`; `usuario.twoFactorEnabled` refleja el estado 2FA.

### Capa HTTP

`src/api/axiosClient.js` crea una instancia única de Axios:

- `baseURL`: `import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'`. En local se usa `/api/v1` y Vite lo proxya a `http://localhost:8081`.
- Header `Accept: application/json`, `Content-Type: application/json`.
- Request interceptor: agrega `Authorization: Bearer <token>`.
- Response interceptor:
  - extrae `message` y `errors[]` del backend en `error.apiMessage` / `error.apiErrors`;
  - `401`: limpia sesión, emite evento y redirige a `/login` (excepto en llamadas de autenticación);
  - `403`: marca `error.forbidden` y emite `geotour:forbidden`.

`src/api/client.js` solo re-exporta esta instancia para no romper imports antiguos.

`src/api/adapters.js` implementa el **doble contrato**: usa los nombres nuevos (`email`, `estadoMexico`, `categoria`, `horariosDisponibles`, `imagenes`, `horaInicio`) pero acepta alias antiguos (`correo`, `estado`, `precioBase`, `capacidad`). Las operaciones no disponibles en despliegues antiguos degradan con aviso: disponibilidad estimada, subida de imágenes no soportada y `PATCH /estado` con fallback a cancelar.

`src/api/geotourApi.js` agrupa los endpoints:

| Objeto | Métodos |
|---|---|
| `authApi` | `login`, `register`, `setup2fa`, `enable2fa`, `verify2fa`, `disable2fa` |
| `destinosApi` | `listar`, `obtener`, `crear`, `actualizar`, `eliminar`, `clima`, `disponibilidad`, `subirImagenes` |
| `reservasApi` | `crear`, `misReservas`, `porCodigo`, `cancelar`, `listarTodas`, `cambiarEstado`, `eliminar` |
| `resenasApi` | `listarPorDestino`, `crear`, `eliminar` (con alias `resenas`/`reseñas`) |

### Componentes principales

| Archivo | Responsabilidad |
|---|---|
| `Navbar.jsx` | Navegación por rol, acceso a `/seguridad` y logout |
| `Verificar2FA.jsx` | Pantalla de código TOTP o de recuperación tras el login |
| `Seguridad.jsx` | QR, activación, códigos de recuperación y desactivación de 2FA |
| `DestinoCard.jsx` | Tarjeta con imagen, ubicación, precio MXN, cupo y clima bajo demanda |
| `MapaLeaflet.jsx` | Mapa real con pin propio; en admin permite elegir coordenadas |
| `ReservaModal.jsx` | Selección de fecha, turno disponible, asistentes, notas y total |
| `ResenasModal.jsx` | Lista y alta de reseñas desde el catálogo |
| `ResenasDestino.jsx` | Sección completa de reseñas en el detalle del destino |
| `ReviewModal.jsx` | Formulario de reseña |
| `DestinoFormModal.jsx` | Alta/edición con estado, ciudad, categoría, horarios, Nominatim, mapa e imágenes |
| `WidgetClima.jsx` | Consulta y visualización del clima |
| `StarRating.jsx` | Calificación visual |
| `Alert.jsx`, `Loader.jsx`, `Modal.jsx`, `ConfirmDialog.jsx` | UI genérica |
| `ProtectedRoute.jsx` | Guard de rutas por autenticación/rol |

### Estilos

- `src/index.css`: directivas Tailwind, clases compartidas (`container-page`, `input`, `btn-primary`, `card`, tablas, etc.) y estilos del pin de Leaflet.
- `tailwind.config.js`: paleta `brand`, fuente Inter, animaciones `float` y `fadeUp`.
- `index.html`: carga Inter desde Google Fonts y referencia `/favicon.svg`.

### Configuración y proxy

`vite.config.js` en el entorno actual:

- Frontend fijo en **5174** (`strictPort`), porque el 5173 está ocupado por otro proyecto.
- Proxy:

```js
'/api'     → http://localhost:8081
'/uploads' → http://localhost:8081
```

- Preview en **4173** con el mismo proxy.

`.env.example`:

```env
VITE_API_URL=http://localhost:8080/api/v1
```

`.env` local (para usar el proxy):

```env
VITE_API_URL=/api/v1
```

> Si se libera el puerto 8080, se puede apuntar `VITE_API_URL` directamente a `http://localhost:8080/api/v1` y ajustar el `target` del proxy.

---

## 6. Arquitectura del backend

El código está bajo el paquete `com.geotour.api` y sigue una arquitectura en capas:

```text
Controller  →  Service  →  Repository  →  Entity/JPA
     ↓            ↓
    DTO        Mapper
```

### Capas y archivos importantes

| Capa | Ubicación | Responsabilidad |
|---|---|---|
| Controladores | `controller/` | Exponer REST, validar DTOs, documentar con Swagger |
| Servicios | `service/` | Reglas de negocio y transacciones |
| Repositorios | `repository/` | Consultas JPA |
| Entidades | `entity/` | Modelo relacional |
| DTOs | `dto/` | Contratos de request/response |
| Mapper | `mapper/DtoMapper.java` | Entity → DTO |
| Seguridad | `security/` | JWT, filtros y respuestas 401/403 |
| Configuración | `config/` | Security, CORS, cache, OpenAPI, seed, WebClient |
| Excepciones | `exception/` | `@RestControllerAdvice` y errores uniformes |
| SQL | `resources/db/` | Esquema canónico y datos de prueba |

### Modelo de datos

| Tabla | Descripción |
|---|---|
| `roles` | `ROLE_ADMIN`, `ROLE_USER` |
| `usuarios` | Nombre, correo único, password BCrypt, rol, `two_factor_enabled`, `two_factor_secret` cifrado |
| `destinos` | Nombre único, estado de México, ciudad/municipio, categoría, descripción, `descripcion_experiencia`, `duracion_minutos`, lat/long, precio base por persona, capacidad por horario, horarios e imágenes |
| `reservas` | Código, usuario, destino, fecha, `horaInicio`, asistentes, notas, precio total, `monto_reembolso`, estado (`PENDIENTE`/`CONFIRMADA`/`COMPLETADA`/`CANCELADA`) |
| `resenas` | Usuario, destino, calificación 1–5, comentario, fecha; única por usuario+destino |
| `recuperacion_2fa` | Códigos de recuperación hasheados con BCrypt y de un solo uso |

Definición: `../awoas_back/src/main/resources/db/schema.sql`.
Datos iniciales: `../awoas_back/src/main/resources/db/data.sql`.
Migración para bases existentes: `../awoas_back/src/main/resources/db/migration-experiencias.sql`.

### Reglas de negocio relevantes

- **AuthService**: normaliza correo, evita duplicados, codifica contraseña con BCrypt, asigna `ROLE_USER` en registro y emite JWT. Si el usuario tiene 2FA, emite un challenge en lugar del JWT.
- **TwoFactorService**: genera secreto TOTP, lo cifra AES-GCM en BD, verifica códigos, administra códigos de recuperación y emite el JWT solo tras la verificación.
- **DestinoService**: nombre único, filtros por nombre/estado/ciudad/categoría/activo, gestión de `descripcionExperiencia` y `duracionMinutos` (15–1440, por defecto 120), horarios e imágenes, e invalida la caché del clima al editar o borrar un destino.
- **ReservaService**:
  - calcula `precioBasePorPersona × numeroAsistentes`;
  - valida el cupo del horario elegido para esa fecha (excluye canceladas) con `GET /destinos/{id}/disponibilidad`;
  - rechaza reservas del mismo usuario y día cuyos rangos `horaInicio + duracionMinutos` se traslapen;
  - crea la reserva en estado `PENDIENTE` con código único `GT-MX-...`;
  - permite cancelar al dueño con al menos 7 días de anticipación (reembolso del 70% en `montoReembolso`); el administrador puede cancelar sin ese plazo;
  - cambia a `CONFIRMADA`/`COMPLETADA` solo al administrador.
- **ResenaService**: una reseña por usuario y destino; borrado solo por autor o admin.
- **ClimaService**: cache Caffeine por destino, use OpenWeather si hay key y Open-Meteo si no.
- **GlobalExceptionHandler**: respuestas uniformes con `timestamp`, `status`, `error`, `message`, `path` y `errors`.

### Seguridad

`config/SecurityConfig.java`:

- CSRF desactivado (API stateless).
- Sesiones `STATELESS`.
- Filtro JWT antes de `UsernamePasswordAuthenticationFilter`.
- Público: `/api/v1/auth/**`, `GET /api/v1/destinos/**`, Swagger y OpenAPI.
- `ROLE_USER`: crear reserva, ver mis reservas, crear reseñas.
- `ROLE_ADMIN`: CRUD de destinos, listar/eliminar reservas.
- Cancelar reserva y borrar reseña: dueño o admin.

`JwtAuthenticationFilter` lee `Authorization: Bearer ...`, valida con `JwtUtils`, carga `UserDetails` y pobla el `SecurityContext`. Los tokens con claim `purpose=TWO_FACTOR_CHALLENGE` se rechazan explícitamente para endpoints normales: solo sirven en `/auth/2fa/verify`.

### Autenticación de dos factores (2FA)

Es TOTP compatible con Google Authenticator/Authy. El flujo:

```text
1. POST /auth/2fa/setup  → secreto + QR (se guarda cifrado, aún inactivo)
2. POST /auth/2fa/enable → valida 1 código real, activa 2FA y entrega 8 códigos de recuperación
3. POST /auth/login      → si 2FA activo: requiresTwoFactor=true + challengeToken (5 min)
4. POST /auth/2fa/verify → header X-2FA-Challenge + código TOTP o recuperación → JWT normal
```

Puntos clave:

- El secreto se cifra con **AES/GCM** usando `TWO_FACTOR_ENCRYPTION_KEY`; nunca se guarda en texto plano.
- Los códigos de recuperación se guardan como hash BCrypt y se marcan como usados tras un empleo.
- El challenge token es un JWT de corta duración con claim `purpose=TWO_FACTOR_CHALLENGE`; **no autoriza** el API normal.
- `/2fa/setup`, `/2fa/enable` y `/2fa/disable` requieren JWT; desactivar exige además la contraseña.
- `/2fa/verify` (público) usa el header `X-2FA-Challenge`, permitido también en CORS.

Archivos: `dto/TwoFactor*.java`, `entity/CodigoRecuperacion2FA.java`, `repository/CodigoRecuperacionRepository.java`, `service/TwoFactorService.java`, `security/JwtUtils.java`, `controller/AuthController.java`, `db/schema.sql` y en el front `pages/Verificar2FA.jsx`, `pages/Seguridad.jsx`, `context/AuthContext.jsx`.

### CORS

Los orígenes permitidos se configuran en `app.cors.allowed-origins`:

```yaml
${CORS_ALLOWED_ORIGINS:http://localhost:5173,http://localhost:5174}
```

En el entorno actual se pasa por variable de entorno al arrancar el JAR. Es importante incluir `http://localhost:5174`, porque el navegador envía el header `Origin` en POST aunque la petición pase por el proxy.

### Endpoints REST

Base: `/api/v1`

| Método | Ruta | Acceso | Éxito |
|---|---|---|---|
| POST | `/auth/register` | Público | 201 |
| POST | `/auth/login` | Público | 200 (JWT o challenge 2FA) |
| POST | `/auth/2fa/setup` | JWT | 200 |
| POST | `/auth/2fa/enable` | JWT | 200 |
| POST | `/auth/2fa/disable` | JWT + contraseña | 204 |
| POST | `/auth/2fa/verify` | `X-2FA-Challenge` | 200 |
| GET | `/destinos` | Público | 200 |
| GET | `/destinos/{id}` | Público | 200 |
| GET | `/destinos?nombre=&estadoMexico=&ciudadMunicipio=&categoria=&activo=` | Público | 200 |
| POST | `/destinos` | ADMIN | 201 |
| PUT | `/destinos/{id}` | ADMIN | 200 |
| DELETE | `/destinos/{id}` | ADMIN | 204 |
| POST | `/destinos/{id}/imagenes` | ADMIN | 200 |
| GET | `/destinos/{id}/disponibilidad?fecha=YYYY-MM-DD` | Público | 200 |
| GET | `/destinos/{destinoId}/clima` | Público | 200 |
| GET | `/destinos/{destinoId}/resenas` | Público | 200 |
| POST | `/destinos/{destinoId}/resenas` | USER | 201 |
| GET | `/destinos/{destinoId}/reseñas` | Público | 200 |
| POST | `/destinos/{destinoId}/reseñas` | USER | 201 |
| DELETE | `/resenas/{id}` | USER autor / ADMIN | 204 |
| DELETE | `/reseñas/{id}` | USER autor / ADMIN | 204 |
| POST | `/reservas` | USER | 201 |
| GET | `/reservas/mis-reservas` | USER | 200 |
| PUT | `/reservas/{id}/cancelar` | USER dueño / ADMIN | 200 |
| GET | `/reservas` | ADMIN | 200 |
| DELETE | `/reservas/{id}` | ADMIN | 204 |

Las rutas con `ñ` son alias de compatibilidad de las rutas ASCII.

### Documentación de la API

- Swagger UI: `http://localhost:8081/swagger-ui.html`
- JSON: `http://localhost:8081/v3/api-docs`
- YAML: `http://localhost:8081/v3/api-docs.yaml`
- Contrato exportado: `../awoas_back/docs/openapi.yaml`
- Colección Postman: `../awoas_back/docs/postman/`
- Reporte de documentación: `../awoas_back/docs/U4-Practica-Documentacion-API.md`

---

## 7. Cómo ejecutarlo

### Requisitos

- Node.js y npm.
- JDK 17.
- Docker con Docker Compose.
- En macOS, si `java` no está enlazado, usar la ruta de Homebrew:
  `/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home`.

### 1. Base de datos

El contenedor del proyecto se llama `geotour-postgres` y carga automáticamente `schema.sql` y `data.sql`.

En este equipo ya está activo y mapeado al puerto **5433**:

```bash
docker ps --filter name=geotour-postgres
```

Si hay que crearlo desde cero y el puerto 5432 está libre:

```bash
cd ../awoas_back
docker compose up -d postgres
```

Si 5432 está ocupado, ajustar el mapeo en `docker-compose.yml` a `5433:5432`.

> Si la base de datos **ya existía antes de añadir 2FA**, Hibernate no puede agregar `two_factor_enabled NOT NULL` porque hay filas previas. Ejecutar una vez:
>
> ```bash
> docker exec -i geotour-postgres psql -U postgres -d geotour \
>   -f /dev/stdin < ../awoas_back/src/main/resources/db/migration-2fa.sql
> ```
>
> En una BD nueva no hace falta: `schema.sql` ya incluye las columnas y la tabla `recuperacion_2fa`.

### 2. Backend

```bash
cd ../awoas_back
export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home

./mvnw -q -DskipTests package

SERVER_PORT=8081 \
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/geotour \
CORS_ALLOWED_ORIGINS='http://localhost:5173,http://localhost:5174' \
OPENAPI_SERVER_URL=http://localhost:8081 \
$JAVA_HOME/bin/java -jar target/geotour-api-1.0.0.jar
```

Pruebas:

```bash
./mvnw test
```

### 3. Frontend

```bash
cd awoas_front
npm ci
cp .env.example .env
npm run dev
```

Abrir **http://localhost:5174/**.

Build y preview:

```bash
npm run build
npm run preview   # http://localhost:4173
```

### Cuentas de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@geotour.mx` | `Admin123!` |
| Usuario | `usuario@geotour.mx` | `User123!` |

También puedes registrar usuarios nuevos desde `/register`.

---

## 8. Variables de entorno

### Frontend

| Variable | Valor actual | Uso |
|---|---|---|
| `VITE_API_URL` | `/api/v1` en local; `http://localhost:8080/api/v1` por defecto | Base URL usada por Axios; si empieza con `/`, Vite la proxya al backend |

### Backend

| Variable | Valor en este entorno | Uso |
|---|---|---|
| `SERVER_PORT` | `8081` | Puerto HTTP de la API |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://localhost:5433/geotour` | Conexión a PostgreSQL |
| `SPRING_DATASOURCE_USERNAME` | `postgres` | Usuario DB |
| `SPRING_DATASOURCE_PASSWORD` | `postgres` | Contraseña DB |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:5174` | Orígenes permitidos |
| `JWT_SECRET_KEY` | ver `.env.example` | Secreto HMAC (mínimo 32 bytes en hex) |
| `JWT_EXPIRATION_MS` | `86400000` | Vigencia del token (24 h) |
| `TWO_FACTOR_ISSUER` | `GeoTour` | Nombre del emisor en la app autenticadora |
| `TWO_FACTOR_ENCRYPTION_KEY` | ver `.env.example` | Clave AES para cifrar el secreto TOTP |
| `TWO_FACTOR_CHALLENGE_MS` | `300000` | Vigencia del challenge 2FA (5 min) |
| `TWO_FACTOR_RECOVERY_CODES` | `8` | Cantidad de códigos de recuperación |
| `OPENWEATHER_API_KEY` | vacío | Si se llena, se usa OpenWeather |
| `OPENWEATHER_BASE_URL` | `https://api.openweathermap.org/data/2.5` | Base de OpenWeather |
| `CLIMA_CACHE_TTL_MINUTES` | `30` | TTL de la caché de clima |
| `ADMIN_EMAIL` | `admin@geotour.mx` | Seed del administrador |
| `ADMIN_PASSWORD` | `Admin123!` | Seed del administrador |
| `OPENAPI_SERVER_URL` | `http://localhost:8081` | URL mostrada en Swagger |

> Spring Boot no lee `.env` automáticamente: esas variables deben exportarse en el shell, configurarse en la IDE o pasarse al iniciar el JAR.

---

## 9. Mapa rápido: “¿dónde está…?”

| Necesito cambiar… | Archivo |
|---|---|
| Rutas del frontend | `src/App.jsx` |
| Login/registro UI | `src/pages/Login.jsx`, `src/pages/Register.jsx` |
| Verificación y config 2FA (front) | `src/pages/Verificar2FA.jsx`, `src/pages/Seguridad.jsx`, `src/context/AuthContext.jsx` |
| Catálogo, búsqueda y filtros | `src/pages/Destinos.jsx` |
| Detalle + clima + reseñas | `src/pages/DetalleDestino.jsx` |
| Panel de administración | `src/pages/AdminDestinos.jsx`, `src/pages/AdminReservas.jsx` |
| Sesión JWT en el cliente | `src/context/AuthContext.jsx` |
| Token en peticiones / 401 / 403 | `src/api/client.js` |
| Lista de endpoints del front | `src/api/geotourApi.js` |
| Colores, botones, tablas | `tailwind.config.js`, `src/index.css` |
| Puerto o proxy del front | `vite.config.js` |
| Icono del sitio | `public/favicon.svg`, `index.html` |
| Endpoints REST | `../awoas_back/src/main/java/com/geotour/api/controller/` |
| Reglas de negocio | `../awoas_back/src/main/java/com/geotour/api/service/` |
| Consultas a base de datos | `../awoas_back/src/main/java/com/geotour/api/repository/` |
| Modelo JPA | `../awoas_back/src/main/java/com/geotour/api/entity/` |
| DTOs y validaciones | `../awoas_back/src/main/java/com/geotour/api/dto/` |
| Seguridad y JWT | `../awoas_back/src/main/java/com/geotour/api/security/`, `config/SecurityConfig.java` |
| Lógica 2FA y códigos de recuperación | `../awoas_back/src/main/java/com/geotour/api/service/TwoFactorService.java`, `entity/CodigoRecuperacion2FA.java` |
| Endpoints 2FA | `../awoas_back/src/main/java/com/geotour/api/controller/AuthController.java` |
| CORS, cache, OpenAPI | `../awoas_back/src/main/java/com/geotour/api/config/` |
| Errores JSON uniformes | `../awoas_back/src/main/java/com/geotour/api/exception/GlobalExceptionHandler.java` |
| Esquema y datos iniciales | `../awoas_back/src/main/resources/db/` |
| Configuración por entorno | `../awoas_back/src/main/resources/application*.yml` |
| Contrato OpenAPI y Postman | `../awoas_back/docs/` |

---

## 10. Solución de problemas rápida

| Síntoma | Causa probable | Solución |
|---|---|---|
| `403 Invalid CORS request` en el registro | El backend no permite el origen `5174` | Incluir `http://localhost:5174` en `CORS_ALLOWED_ORIGINS` y reiniciar |
| El front carga pero no hay destinos | API caída o puerto incorrecto | Verificar `http://localhost:8081/api/v1/destinos` y el proxy en `vite.config.js` |
| `favicon.ico 404` | Falta el link del icono | Ya existe `public/favicon.svg` y su `<link>` en `index.html` |
| Warnings de React Router | Flags de v7 no activados | Ya están activados en `src/main.jsx` |
| “Download React DevTools” | Mensaje informativo del navegador | Ignorar o instalar la extensión |
| Clima con error 502 | Servicio externo sin key o sin acceso | Sin key se usa Open-Meteo; revisar conectividad |
| `java` no encontrado | JDK 17 no enlazado | Usar la ruta absoluta de Homebrew indicada arriba |
| El login pide código pero no aparece la pantalla | Challenge guardado en SessionStorage ausente | Volver a `/login` e iniciar sesión de nuevo |
| `El desafio 2FA es invalido o ha expirado` | Pasaron >5 min o se reutilizó el challenge | Repetir el login para generar uno nuevo |
| El código TOTP siempre falla | La app tiene otro secreto o reloj desincronizado | Escanear el QR de `/seguridad` otra vez; el verificador admite ±30 s |
| CORS al verificar 2FA | Falta `X-2FA-Challenge` en allowed headers | Ya está incluido en `SecurityConfig.java` |

---

## 11. Estado actual verificado

- `npm ci` ✔
- `npm run build` ✔ (incluye Leaflet/React Leaflet 4)
- `./mvnw test` ✔
- Frontend en `http://localhost:5174/` ✔
- API en `http://localhost:8081/` ✔
- PostgreSQL en `localhost:5433` ✔
- `GET /api/v1/destinos` con destinos mexicanos → `200` ✔
- `GET /destinos/1/disponibilidad?fecha=2026-11-26` → `200` con horarios ✔
- Login demo `usuario@geotour.mx / User123!` y `admin@geotour.mx / Admin123!` → `200` ✔
- Registro con `Origin: http://localhost:5174` → `201` ✔ (CORS incluye 5174)
- Crear reserva con `horaInicio` → `201`, `PATCH /estado` → `200`, eliminación → `204` ✔
- Consulta de clima → `200` ✔
- 2FA: setup → enable → login con challenge → verify → JWT ✔
- Challenge 2FA rechazado en endpoints normales ✔
- Código de recuperación de un solo uso ✔
- Desactivación 2FA con contraseña ✔
