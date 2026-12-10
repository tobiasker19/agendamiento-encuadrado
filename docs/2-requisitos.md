# 2. Requisitos

Qué pide la prueba, ordenado por prioridad. Las casillas muestran el avance.

---

## El problema

En un centro médico trabajan varios profesionales. El paciente debe tener claro **qué servicio** agenda y **con quién**. Solo los administradores del centro pueden cambiar lo que se muestra en su perfil público.

La solución es una aplicación web con dos partes:
1. **Plataforma del profesional:** con login. Lo que se ve depende del rol.
2. **Vista pública del centro:** sin login. El paciente elige profesional, servicio y hora.

---

## Conceptos

1. **Centro:** nombre, descripción, horario por día, servicios y un equipo.
2. **Integrante:** persona que pertenece a un centro con un rol. Ingresa con su correo.
3. **Servicio:** una atención (ej. "Sesión psicológica"), con nombre, precio en CLP y duración propios. Pertenece al **centro** y lo ofrecen uno o varios de sus profesionales.
4. **Agendamiento:** paciente + profesional + servicio + fecha y hora.
5. **Paciente:** no tiene cuenta. Solo deja sus datos al agendar.

---

## Roles

| Acción | Administrador | Profesional | Recepcionista |
|---|---|---|---|
| Ver su propia agenda | ✅ | ✅ | — |
| Ver la agenda de todo el centro | ✅ | ❌ | ✅ |
| Gestionar sus propios agendamientos | ✅ | ✅ | ❌ |
| Gestionar agendamientos de otros | ✅ | ❌ | ❌ |
| Editar el centro y sus servicios | ✅ | ❌ | ❌ |
| Atiende y aparece en el perfil público | ✅ | ✅ | ❌ |

1. El enunciado sugiere los nombres Administrador, Miembro y Limitado, y los deja a criterio (ver "Manejo de permisos" en el [enunciado](1-enunciado.md)).
2. El rol siempre se muestra en pantalla (ej. "Recepcionista · Solo lectura").
3. El Administrador también es profesional del centro: atiende y además lo gestiona.

---

## Mínimos

### Plataforma del profesional
- [x] Login y logout con correo y contraseña.
- [x] Sin sesión, cualquier vista privada redirige al login.
- [x] Permisos según rol, revisados en el frontend **y** en el backend.
- [x] Ver agendamientos: paciente, cuándo, servicio y con quién.
- [x] Editar el centro: nombre, descripción (máx. 400 caracteres) y horario. El enunciado permite un horario igual todos los días; se hace por día, con tramos y días cerrados.
- [x] Disponibilidad de cada profesional en el centro: días y tramos, dentro del horario del centro y sin cruzarse con otros centros. *Decisión propia:* el enunciado no la pide, pero sin ella todos atenderían durante todo el horario del centro.
- [x] Servicios: crear, editar y eliminar (nombre, categoría, precio en CLP, duración y qué profesionales lo ofrecen).

### Vista pública
- [x] URL según el nombre del centro, sin login (`/centro/<nombre>`).
- [x] Muestra nombre, descripción, horario, profesionales con su especialidad y servicios.
- [x] Agendar empezando por el servicio **o** por el profesional.
- [x] Horas disponibles según la duración del servicio, el horario del centro y la agenda del profesional.
- [x] Datos del paciente: nombre, correo y teléfono, más un comentario opcional.
- [x] Pantalla de éxito, o aviso de qué dato falta o está mal.

---

## Deseables

- [x] Reagendar y cancelar.
- [x] Agendar desde la plataforma, con horas exclusivas del profesional ("agenda cerrada").
- [x] Agenda en formato calendario.
- [x] Términos y condiciones que el paciente acepta al agendar.

---

## Bonus

- [x] Varios centros, con permisos separados (el admin de A no toca B).
- [x] Base de datos en la nube (Neon), con la aplicación desplegada en Render.

---

## Supuestos

1. **Los centros, integrantes y roles vienen precargados.**
   1. El enunciado dice "los usuarios y contraseñas puedes fijarlos tú" y no pide crear centros ni invitar integrantes.
   2. En la realidad, un profesional crearía su centro y quedaría como su primer Administrador.
   3. **Los roles los asignaría el Administrador**: al invitar a alguien elige su rol, y después puede cambiarlo o quitarlo del centro.
   4. Regla necesaria en ese caso: un centro siempre debe tener al menos un Administrador, para que nunca quede sin nadie que pueda configurarlo.
   5. Todo esto queda como mejora futura. Hoy los roles se definen en los datos iniciales (`backend/app/seed.py`).
2. **Los datos iniciales se cargan solo si la base está vacía.** Así, con la base en la nube, los cambios no se pierden al reiniciar. Hay un comando aparte para volver a los datos iniciales.
3. **Se muestran los próximos 30 días** para agendar, en vez de "el mes actual" (a fin de mes casi no quedarían días). Sin zonas horarias.
4. **No se envían correos al paciente**, como permite el enunciado.

---

## Entregable

1. Repositorio público con commits claros (conventional commits).
2. README con:
   1. Cómo levantar el proyecto.
   2. Cómo se cumplió cada requisito (2–3 líneas).
   3. Las 3 decisiones más destacables, **escritas por el autor, sin IA**.
   4. Supuestos.
3. Correo a **people@encuadrado.com** con copia a **martin@encuadrado.com** y **rocio@encuadrado.com**.
   - Asunto: `[Prueba Software Engineer] Encuadrado - {Nombre y apellido}`
4. Plazo: **72 horas**. Se evalúa la priorización: mejor algo funcional que todo a medias.
5. Opcional: sección "¿Quieres destacar?" (prototipo basado en una conversación real con un usuario).
