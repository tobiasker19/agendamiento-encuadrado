# Imagen de producción: Flask sirve la API y el build de React desde un mismo dominio.

# 1. Build del frontend
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2. Backend
FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
WORKDIR /app/backend
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PATH="/app/backend/.venv/bin:$PATH" \
    FLASK_APP=app \
    SESSION_COOKIE_SECURE=true

COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --locked --no-dev --no-install-project
COPY backend/ ./
COPY --from=frontend /app/frontend/dist /app/frontend/dist

# Al iniciar: aplica migraciones, carga los datos iniciales solo si la base está vacía y levanta el servidor.
CMD flask db upgrade && flask seed && gunicorn "app:create_app()" --bind "0.0.0.0:${PORT:-5000}" --workers 2
