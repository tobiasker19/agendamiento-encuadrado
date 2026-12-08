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
- [ ] API para editar el centro, su horario, sus días cerrados, la disponibilidad de cada profesional y los servicios, con tests
- [ ] API del perfil público por URL, con redirección de URLs antiguas, con tests
- [ ] Pantalla de configuración
- [ ] Perfil público en `/centro/<nombre>`

---

## Iteración 3: Agendamiento
**Rama:** `feat/agendamiento`

Flujo del paciente, horas disponibles, choques y la agenda del profesional. Las tareas se detallan al comenzar la iteración.

---

## Iteración 4: Deseables
Reagendar y cancelar, agendar desde la plataforma, calendario y TyC. Según el tiempo que quede.

**Solo si alcanza:** crear centros con su primer Administrador desde la aplicación (mejora futura 1).

---

## Iteración 5: Base de datos en la nube y entrega
Neon, despliegue, README y correo.
