# Agendamiento para centros médicos

Prueba técnica para Encuadrado: agendamiento y gestión de permisos para centros.

## Cómo levantarlo

Requisitos: Docker, [uv](https://docs.astral.sh/uv/) y Node 22.

```bash
# Base de datos
docker compose up -d

# Backend (http://127.0.0.1:5000)
cd backend
cp .env.example .env
uv sync
uv run flask db upgrade
uv run flask seed
uv run flask run

# Frontend (http://localhost:5173), en otra terminal
cd frontend
npm install
npm run dev
```

Contraseña de todos los usuarios de prueba: `clave123`. Están listados en el [plan](docs/5-plan.md).

Tests del backend: `uv run pytest` dentro de `backend/`.

## Documentación

Se lee en orden:

1. [Enunciado](docs/1-enunciado.md): qué pide la prueba.
2. [Requisitos](docs/2-requisitos.md): mínimos, deseables, bonus y supuestos.
3. [Decisiones](docs/3-decisiones.md): qué se decidió y por qué.
4. [Arquitectura](docs/4-arquitectura.md): cómo está construido.
5. [Plan](docs/5-plan.md): iteraciones y avance.
