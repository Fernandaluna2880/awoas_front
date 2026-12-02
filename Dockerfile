# =====================================================================
# GeoTour Frontend - build de Vite + nginx para Railway
# =====================================================================

# ---- Etapa 1: compilar la app ----
FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# La app llama a /api/v1 en el mismo origen; nginx lo proxya al backend.
ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build


# ---- Etapa 2: servir con nginx ----
FROM nginx:1.27-alpine

# Elimina la configuracion por defecto; usamos una plantilla con envsubst.
RUN rm -f /etc/nginx/conf.d/default.conf

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template

# Valores por defecto para ejecucion local con `docker run`.
# En Railway se sobreescriben con variables del servicio:
#   PORT         -> puerto que inyecta Railway
#   BACKEND_URL  -> URL publica del backend (sin barra final)
ENV PORT=80
ENV BACKEND_URL=http://localhost:8081

EXPOSE 80

# La imagen oficial de nginx ejecuta envsubst sobre /etc/nginx/templates
# y luego arranca nginx.
