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
│   ├── auth/             # Login, sesión y usuarios
│   │   ├── models.py     # Tabla users
│   │   ├── routes.py     # /api/auth/...
│   │   └── current_user.py
│   ├── centers/          # Centros, miembros y roles
│   │   ├── models.py     # Tablas centers, memberships, URLs antiguas y TyC
│   │   ├── routes.py     # /api/centers/...
│   │   ├── permissions.py  # Qué puede hacer cada rol (la matriz)
│   │   ├── serializers.py  # Cómo se entrega una membresía en la API
│   │   ├── terms.py      # Términos y condiciones: versiones y aceptación
│   │   └── rules.py      # Validaciones del centro
│   ├── schedules/        # Horario del centro, días cerrados, disponibilidad y agenda cerrada
│   ├── services/         # Servicios del centro (models, routes, rules y serializers)
│   ├── appointments/     # Citas
│   │   ├── models.py     # Tabla appointments y la regla que impide cruces
│   │   ├── availability.py  # Cálculo de horas libres
│   │   ├── booking.py    # Guardar y reagendar (lo usan el perfil público y la plataforma)
│   │   ├── rules.py      # Validaciones: hora disponible, datos del paciente
│   │   └── routes.py     # Agenda en la plataforma
│   ├── public/           # Perfil público (sin sesión)
│   ├── demo.py           # Cuentas de ejemplo del login (solo existe por ser una demo)
│   ├── clock.py          # La hora de la agenda: siempre la de Chile
│   ├── request_body.py   # Lectura del JSON de las peticiones
│   ├── health.py         # Estado del backend y la base
│   ├── seed.py           # Datos iniciales
│   ├── errors.py         # Formato de errores de la API
│   ├── frontend.py       # En producción, Flask entrega el build de React
│   └── slug.py           # Nombre → URL
├── migrations/           # Cambios de la base de datos (Alembic)
└── tests/
frontend/src/
├── main.tsx              # Punto de entrada
├── router.tsx            # Todas las rutas
├── api/                  # Llamadas al backend (client.ts + un archivo por tema)
├── auth/                 # Sesión y protección de rutas
├── components/           # Piezas reutilizables (Button, TextField, Logo…)
├── pages/                # Pantallas, en una carpeta por área:
│   ├── public/           #   portada, perfil del centro y del profesional (sin sesión)
│   ├── booking/          #   flujo de agendar del paciente
│   ├── login/            #   login y cuentas de prueba
│   ├── center/           #   elegir centro, estructura del panel e inicio
│   ├── agenda/           #   agenda, agendar desde la plataforma y agenda cerrada
│   ├── settings/         #   configuración del centro
│   └── errors/           #   sin permiso y página no encontrada
├── utils/                # Formato de precios, duraciones y horarios
└── styles/               # Variables de diseño
```

**Reglas:**
1. Cada carpeta agrupa una sola cosa. En el backend, un tema del negocio con sus tablas (`models.py`), rutas (`routes.py`) y reglas (`rules.py`). Lo que varios temas usan va en `models.py` (consultas) o `serializers.py` (respuestas de la API), nunca importando desde otro `routes.py`.
2. Cada componente o pantalla tiene su `.tsx` y su `.module.css` al lado, con el mismo nombre (`Button.tsx` y `Button.module.css`).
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
| `users` | name, email, password_hash, slug, bio, avatar_url (slug: URL de su perfil público) | 1 y diseño |
| `centers` | name, slug, description, image_url | 1, 2 y diseño |
| `memberships` | user_id, center_id, role, specialty | 1 y 2 |
| `center_hours` | center_id, weekday, starts_at, ends_at (un tramo por fila) | 2 |
| `center_closures` | center_id, date, reason (días cerrados) | 2 |
| `center_slugs` | center_id, slug (URLs antiguas, para redirigir) | 2 |
| `availability` | membership_id, weekday, starts_at, ends_at (disponibilidad de cada profesional, un tramo por fila) | 2 |
| `services` | center_id, category, name, price_clp, duration_minutes, archived_at | 2 |
| `service_professionals` | service_id, membership_id (quién ofrece cada servicio) | 2 |
| `center_terms` | center_id, version, content, created_at (cada cambio de los TyC es una versión nueva) | 4 |
| `reserved_hours` | membership_id, weekday, starts_at, ends_at (agenda cerrada: horas que el profesional agenda él mismo) | 4 |
| `appointments` | center_id, professional_id, professional_user_id, service_id, starts_at, ends_at, datos del paciente, copia del nombre y precio del servicio (la duración queda en starts_at y ends_at), status, terms_id y terms_accepted_at (versión de los TyC aceptada y cuándo). PostgreSQL rechaza dos citas confirmadas de la misma persona que se crucen, en cualquier centro | 3 |

---

## Endpoints

| Método | Ruta | Qué hace | Iteración |
|---|---|---|---|
| POST | `/api/auth/login` | Inicia sesión. Con `remember`, la sesión dura 30 días | 1, diseño |
| POST | `/api/auth/logout` | Cierra sesión | 1 |
| GET | `/api/auth/me` | Usuario, sus centros, roles y permisos | 1 |
| PATCH | `/api/auth/me` | Editar el perfil propio: el "Sobre mí". Solo quien atiende en algún centro (la Recepcionista no tiene perfil público) | diseño |
| GET | `/api/auth/demo-accounts` | Cuentas de ejemplo del login: una por rol y una con varios centros | diseño |
| GET | `/api/centers/<id>` | Datos del centro (si perteneces) | 1 |
| PATCH | `/api/centers/<id>` | Editar nombre y descripción (cambia la URL) | 2 |
| GET | `/api/centers/<id>/settings` | Todo lo de la pantalla de configuración | 2 |
| PUT | `/api/centers/<id>/hours` | Reemplazar el horario de la semana | 2 |
| PUT | `/api/centers/<id>/closures` | Reemplazar los días cerrados | 2 |
| PUT | `/api/centers/<id>/team/<membership_id>` | Especialidad y disponibilidad de quien atiende | 2 |
| POST | `/api/centers/<id>/services` | Crear servicio | 2 |
| PUT | `/api/centers/<id>/services/<service_id>` | Editar servicio | 2 |
| DELETE | `/api/centers/<id>/services/<service_id>` | Eliminar (archivar) servicio | 2 |
| PUT | `/api/centers/<id>/terms` | Cambiar los TyC (crea una versión nueva si el texto cambió) | 4 |
| GET | `/api/public/centers` | Centros con quienes atienden en ellos, para la portada | diseño |
| GET | `/api/public/centers/<slug>` | Perfil público, sin sesión, con los TyC vigentes. Acepta URLs antiguas y devuelve la actual | 2, 4 |
| GET | `/api/public/professionals/<slug>` | Perfil público de un profesional: biografía y servicios en cada centro donde atiende. Las recepcionistas no tienen | diseño |
| GET | `/api/public/centers/<slug>/availability?service_id=&professional_id=` | Horas disponibles de los próximos 30 días | 3 |
| POST | `/api/public/centers/<slug>/appointments` | Agendar: servicio, profesional, hora, datos del paciente y versión de los TyC aceptada | 3, 4 |
| GET | `/api/centers/<id>/appointments` | Agenda desde hoy. El Profesional ve solo sus citas; el comentario del paciente solo lo ven el Administrador y quien atiende | 3 |
| GET | `/api/centers/<id>/availability?service_id=&professional_id=` | Horas libres desde la plataforma, incluidas las de agenda cerrada (marcadas). Con `appointment_id` (reagendar) usa el profesional y la duración de esa cita | 4 |
| POST | `/api/centers/<id>/appointments` | Agendar desde la plataforma: el Profesional a sus pacientes, el Administrador a cualquiera | 4 |
| PATCH | `/api/centers/<id>/appointments/<appointment_id>` | Reagendar: nueva hora, mismo profesional, servicio y duración acordada | 4 |
| POST | `/api/centers/<id>/appointments/<appointment_id>/cancel` | Cancelar: la cita queda como cancelada y la hora se libera | 4 |
| GET, PUT | `/api/centers/<id>/team/<membership_id>/reserved` | Horas de agenda cerrada, dentro de la disponibilidad. Las edita el mismo profesional o el Administrador | 4 |

Se completa en cada iteración.

**Errores:** 400 datos inválidos (con código `slot_unavailable` si la hora elegida ya no está disponible), 401 sin sesión, 403 sin permiso, 404 no existe, 409 horario ocupado en otro centro, la hora se acaba de tomar o los TyC cambiaron mientras se agendaba.

---

## Rutas del frontend

| URL | Pantalla | Iteración |
|---|---|---|
| `/` | Portada: centros para agendar y acceso a la plataforma | diseño |
| `/login` | Login con cuentas de prueba | 1, diseño |
| `/panel` | Elegir centro | 1 |
| `/panel/<id>` | Inicio del centro: citas de hoy y de la semana, próximas citas, accesos rápidos según el rol y sus permisos | 1, diseño |
| `/panel/<id>/agenda` | Agenda desde hoy, en lista por día o en calendario semanal (`?vista=calendario`). El Profesional ve la suya; Administrador y Recepcionista, la del centro. Reagendar y cancelar en cada cita. Administrador y Recepcionista filtran por profesional o "solo mis citas" (`?profesional=`) | 3, 4, diseño |
| `/panel/<id>/agenda/nueva` | Agendar desde la plataforma, incluidas las horas de agenda cerrada (Administrador y Profesional) | 4 |
| `/panel/<id>/agenda/cerrada` | Marcar las horas de agenda cerrada dentro de la propia disponibilidad (Administrador y Profesional) | 4 |
| `/panel/<id>/perfil` | Mi perfil: editar el "Sobre mí" (Administrador y Profesional) | diseño |
| `/panel/<id>/configuracion` | Configuración: datos, servicios, horario, equipo, días cerrados y TyC, una sección a la vez (`?seccion=`) (solo Administrador) | 2, 4, diseño |
| `/centro/<nombre>` | Perfil público del centro, sin sesión, con sus TyC | 2, 4 |
| `/p/<nombre>` | Perfil público del profesional, sin sesión: servicios por centro, "Sobre mí" y dónde trabaja | diseño |
| `/centro/<nombre>/agendar` | Agendar: por servicio o por profesional (`?servicio=` o `?profesional=` desde el perfil), hora, datos y éxito | 3 |

El menú del centro solo muestra las secciones que el rol puede usar. Si alguien escribe la URL de otra, ve "sin permiso" en esa misma URL, sin redirigir, y el backend responde 403 de todas formas.

Se completa en cada iteración.
