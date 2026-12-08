# 4. Arquitectura

Cómo está construido el proyecto.

---

## Stack

| Parte | Tecnología |
|---|---|
| Backend | Python 3.12 + Flask (API en JSON), SQLAlchemy, Alembic, pytest |
| Frontend | React + TypeScript (Vite), React Router, TanStack Query |
| Base de datos | PostgreSQL: Docker en local, Neon en la nube |

Flask y React son el stack que usa Encuadrado.

---

## Carpetas

```text
docker-compose.yml        # Base de datos local
backend/
├── app/
│   ├── __init__.py       # Crea la aplicación
│   ├── models.py         # Tablas
│   ├── seed.py           # Datos iniciales
│   ├── errors.py         # Formato de errores de la API
│   ├── slug.py           # Nombre → URL
│   └── api/              # Endpoints, un archivo por tema (health, auth…)
├── migrations/           # Cambios de la base de datos (Alembic)
└── tests/
frontend/src/
├── main.tsx              # Punto de entrada
├── router.tsx            # Todas las rutas
├── api/                  # Llamadas al backend (client.ts + un archivo por tema)
├── auth/                 # Sesión y protección de rutas
├── components/           # Piezas reutilizables (Button, TextField, Logo…)
├── pages/                # Una pantalla por archivo
└── styles/               # Variables de diseño
```

**Reglas:**
1. Cada carpeta agrupa una sola cosa.
2. Cada componente o pantalla tiene su `.tsx` y su `.module.css` al lado.
3. Si un archivo crece demasiado, se separa.

---

## Qué hace el servidor y qué hace el navegador

| Tema | Servidor | Navegador |
|---|---|---|
| Sesión | Valida la contraseña | Redirige al login si no hay sesión |
| Permisos | Revisa el rol en cada petición (403 si no corresponde) | Oculta lo que el rol no puede hacer |
| Horas disponibles | Las calcula | Las muestra |
| Agendar | Valida choques y guarda | Desactiva el botón y muestra errores |
| Validaciones | La definitiva | La inmediata, para no hacer esperar |

---

## Tablas

| Tabla | Campos principales | Iteración |
|---|---|---|
| `users` | name, email, password_hash | 1 |
| `centers` | name, slug, description, opening_time, closing_time | 1 y 2 |
| `memberships` | user_id, center_id, role | 1 |
| `services` | center_id, name, price_clp, duration_minutes, archived_at | 2 |
| `appointments` | center_id, professional_id, service_id, starts_at, ends_at, datos del paciente, copia del precio, status | 3 |

---

## Endpoints

| Método | Ruta | Qué hace | Iteración |
|---|---|---|---|
| POST | `/api/auth/login` | Inicia sesión | 1 |
| POST | `/api/auth/logout` | Cierra sesión | 1 |
| GET | `/api/auth/me` | Usuario, sus centros, roles y permisos | 1 |
| GET | `/api/centers/<id>` | Datos del centro (si perteneces) | 1 |

Se completa en cada iteración.

**Errores:** 401 sin sesión, 403 sin permiso, 404 no existe.

---

## Rutas del frontend

| URL | Pantalla | Iteración |
|---|---|---|
| `/login` | Login | 1 |
| `/panel` | Elegir centro | 1 |
| `/panel/<id>` | Inicio del centro | 1 |

Se completa en cada iteración.
