# 5. Plan

Las iteraciones en orden. Cada una tiene su rama, se prueba y se fusiona a `main` con un Pull Request.

---

## Iteración 1: Acceso y roles
**Rama:** `feat/acceso-roles`

- [x] Estructura del proyecto y base de datos en Docker
- [x] Tablas `users`, `centers` y `memberships`
- [x] Datos iniciales (2 centros, todos los roles)
- [x] Login, logout y `/api/auth/me`
- [x] Permisos por rol y por centro, con tests
- [x] Pantallas: login, elegir centro, inicio del centro y "sin permiso"

**Datos iniciales** (contraseña de todos: `clave123`):

| Persona | Centro Integral Alameda | Clínica Kinésica Ñuñoa |
|---|---|---|
| Camila Rojas | Administrador | — |
| Matías Fernández | Profesional | — |
| Carolina Pérez | Recepcionista | — |
| Felipe Araya | Profesional | Administrador |
| Ignacio Vera | — | Profesional |
| Daniela Torres | — | Recepcionista |
| Tomás Silva | — | — |

---

## Iteración 2: Configuración del centro y perfil público
**Rama:** `feat/configuracion-centro`

- [x] Tablas: descripción del centro, horario por día, días cerrados, URLs antiguas, disponibilidad de cada profesional y servicios
- [x] Datos iniciales: descripción, horario, servicios y disponibilidad de cada profesional
- [x] API para editar el centro, su horario, sus días cerrados, la disponibilidad de cada profesional y los servicios, con tests
- [x] API del perfil público por URL, con redirección de URLs antiguas, con tests
- [x] Pantalla de configuración
- [x] Perfil público en `/centro/<nombre>`

---

## Iteración 3: Agendamiento
**Rama:** `feat/agendamiento`

- [x] Tabla `appointments`, con una regla de PostgreSQL que impide citas cruzadas de una misma persona, aunque sean en centros distintos
- [x] Cálculo de horas disponibles: disponibilidad del profesional dentro del horario del centro, sin días cerrados, horas pasadas ni citas existentes, en bloques según la duración del servicio
- [x] API pública: horas disponibles y agendar, con tests (incluye dos pacientes pidiendo la misma hora)
- [x] API de la agenda en la plataforma según el rol, con tests
- [x] Flujo del paciente en `/centro/<nombre>/agendar`: empezar por servicio o por profesional, elegir hora, datos y confirmación
- [x] Agenda en la plataforma
- [x] Datos iniciales con algunas citas

---

## Iteración 4: Deseables
**Rama:** `feat/deseables`

- [x] Agenda cerrada: el profesional marca horas dentro de su disponibilidad que no se ofrecen en el perfil público
- [x] Agendar desde la plataforma, reagendar y cancelar, con permisos por rol y tests
- [x] Pantallas: agendar cita, agenda cerrada, y reagendar o cancelar desde cada cita
- [x] Agenda en formato calendario: vista semanal, alternativa a la lista
- [x] Términos y condiciones del centro, que el paciente acepta al agendar

**Solo si alcanza:** crear centros con su primer Administrador desde la aplicación (mejora futura 1).

---

## Iteración 5: Base de datos en la nube y entrega
Neon, despliegue, README y correo.
