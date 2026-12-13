# syntax=docker/dockerfile:1

# ==============================================================================
# Stage 1: Backend Production Runtime
# ==============================================================================
FROM node:22-alpine AS backend

WORKDIR /app/backend

ENV NODE_ENV=production \
    PORT=5050

COPY backend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY backend/src ./src

RUN chown -R node:node /app
USER node

EXPOSE 5050

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5050/api/health || exit 1

CMD ["node", "src/server.js"]

# ==============================================================================
# Stage 2: Frontend Vite Build
# ==============================================================================
FROM node:22-alpine AS frontend-build

WORKDIR /app/frontend

ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# ==============================================================================
# Stage 3: Frontend Production Runtime (default target for `docker build .`)
# ==============================================================================
FROM nginx:1.27-alpine AS frontend

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend-build /app/frontend/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
