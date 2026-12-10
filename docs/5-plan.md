# 5. Plan

Las iteraciones en orden. Cada una tiene su rama, se prueba y se fusiona a `main` con un Pull Request.

---

## Iteración 1: Acceso y roles
**Rama:** `feat/acceso-roles`

- [x] Estructura del proyecto y base de datos en Docker
- [x] Tablas `users`, `centers` y `memberships`
- [x] Datos iniciales (2 centros, todos los roles; en la etapa de diseño se agregan 2 más)
- [x] Login, logout y `/api/auth/me`
- [x] Permisos por rol y por centro, con tests
- [x] Pantallas: login, elegir centro, inicio del centro y "sin permiso"

**Datos iniciales** (contraseña de todos: `clave123`):

| Persona | Correo | Centro y rol |
|---|---|---|
| Camila Rojas | camila.rojas@centroalameda.cl | Alameda: Administrador |
| Matías Fernández | matias.fernandez@centroalameda.cl | Alameda: Profesional |
| Carolina Pérez | carolina.perez@centroalameda.cl | Alameda: Recepcionista |
| Felipe Araya | felipe.araya@kinenunoa.cl | Alameda: Profesional · Ñuñoa: Administrador |
| Ignacio Vera | ignacio.vera@kinenunoa.cl | Ñuñoa: Profesional |
| Daniela Torres | daniela.torres@kinenunoa.cl | Ñuñoa: Recepcionista |
| Valentina Muñoz | valentina.munoz@cmprovidencia.cl | Providencia: Administrador |
| Sebastián Herrera | sebastian.herrera@cmprovidencia.cl | Providencia: Profesional |
| Catalina Soto | catalina.soto@cmprovidencia.cl | Providencia: Profesional |
| Javiera Lagos | javiera.lagos@cmprovidencia.cl | Providencia: Recepcionista |
| Rodrigo Fuentes | rodrigo.fuentes@dentalmaipu.cl | Maipú: Administrador |
| Fernanda Castillo | fernanda.castillo@dentalmaipu.cl | Maipú: Profesional |
| Diego Navarro | diego.navarro@dentalmaipu.cl | Maipú: Profesional |
| Paula Contreras | paula.contreras@dentalmaipu.cl | Maipú: Recepcionista |
| Tomás Silva | tomas.silva@correo.cl | Sin centro, para probar ese caso |

El login muestra 4 de ejemplo: una por rol y Felipe, que trabaja en dos centros.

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

## Diseño y experiencia
**Ramas:** `feat/diseno`, `feat/login`

- [x] Notificaciones animadas al guardar, agendar, cancelar y en errores
- [x] Ilustraciones de personas y centros, con iniciales si no hay imagen
- [x] Perfil público de cada profesional en `/p/<nombre>`
- [x] Login: ver contraseña, "Recordarme" y cuentas de prueba
- [x] Portada: cómo funciona, filtros por área, centro y profesional, y acceso a la plataforma
- [x] Datos iniciales con 4 centros y 10 profesionales

---

## Iteración 5: Base de datos en la nube y entrega

- [x] Base de datos en Neon
- [x] Despliegue en Render, automático con cada merge a `main`
- [x] README con requisitos, despliegue y cuentas de prueba
- [x] Revisión final: hora de Chile, permisos explícitos, robustez y CI
- [x] Volver a los datos iniciales en Neon y enviar el correo
