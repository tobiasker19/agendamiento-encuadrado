# 3. Decisiones

Qué se decidió y por qué.

---

## Principios

1. **Nunca perder un agendamiento.** La oferta lo dice: perder una cita "no es admisible".
2. **El servidor es la fuente de verdad.** El frontend oculta botones, pero el backend revisa cada permiso.
3. **Privacidad.** Pedir solo los datos necesarios y no exponer datos de otros pacientes (Ley 21.719).
4. **Producto primero.** Mensajes claros, sin pantallas vacías y sin perder lo que el usuario escribió.
5. **Simple y explicable.** Cada decisión debe poder justificarse. Primero lo que pide el enunciado; lo extra, solo después de cumplirlo.

---

## Decisiones clave

### Datos y permisos
1. **El rol vive en la relación persona–centro**, no en la persona. Así alguien puede ser admin en un centro y profesional en otro.
2. **Los permisos se revisan por centro.** Ser admin del centro A no da permisos sobre el centro B.
3. **Los permisos por rol se definen una sola vez, en el backend.** El frontend recibe la lista de permisos del usuario y no repite la lógica.
4. **Cada servicio pertenece al centro y lo ofrecen uno o varios de sus profesionales**, no necesariamente todos. El enunciado permite asumir que todos ofrecen todo, pero en la práctica cada profesional ofrece lo de su área. Un servicio siempre tiene al menos un profesional; si no, nadie podría atenderlo. Los servicios se agrupan por **categoría** en el perfil público (ej. "Nutrición": consulta, control y mediciones), para que el paciente no vea una lista larga y mezclada.
5. **Cada profesional muestra su especialidad** en el perfil público (ej. "Psicología"), para que el paciente sepa a quién elegir. Va por centro, porque alguien puede tener un enfoque distinto en cada uno.
6. **Cada servicio tiene su propio precio y duración.** El precio va en pesos enteros desde $0, porque hay evaluaciones gratuitas. La duración es cualquier cantidad de minutos mayor a 0, pero nunca más larga que el tramo más largo del horario del centro: un servicio que no cabe en ningún tramo jamás podría agendarse.

### Agendamiento
7. **Dos pacientes no pueden tomar la misma hora.** El backend lo valida y PostgreSQL lo garantiza con una regla que impide que dos citas del mismo profesional se crucen.
8. **El cruce se revisa por persona, no por centro.** Quien trabaja en dos centros no puede tener dos citas a la misma hora en centros distintos.
9. **Las horas disponibles se calculan en el servidor.** Si se calcularan en el navegador, habría que enviar las citas de otros pacientes a cualquier visitante.
10. **La cita guarda una copia de lo acordado: nombre del servicio, precio y duración.** Si el admin cambia o archiva el servicio después, la cita no cambia, y al reagendarla se respeta su duración original.
11. **Nada se borra.** Cancelar cambia el estado y eliminar un servicio lo archiva.
12. **Los bloques de horas dependen de la duración del servicio**, porque no todos duran lo mismo.
13. **"Agenda cerrada" son horas exclusivas del profesional.** Dentro de la disponibilidad que le asigna el Administrador, cada profesional (o el Administrador por él) marca desde la plataforma los días y rangos que quiere reservar, y los cambia cuando quiera; nada queda fijo en el código. Esas horas no se muestran en el perfil público y solo se agendan desde la plataforma. Así, si tiene mucha demanda, sus pacientes no le ocupan todas las horas. Sin horas reservadas su agenda es abierta, con todo reservado es cerrada, y entremedio es la mezcla de ambas que menciona el enunciado.

### Horarios
14. **El horario es del centro y puede cambiar según el día.** Cada día está cerrado o tiene uno o más tramos (ej. 09:00–13:00 y 14:00–19:00, con pausa para almorzar). El enunciado permite un horario igual todos los días, pero se eligió cubrir el caso real: sábados más cortos, domingos cerrados y almuerzo.
15. **Días cerrados:** el Administrador marca fechas puntuales en que el centro no atiende, como feriados.
16. **Disponibilidad de cada profesional en cada centro:** días y tramos dentro del horario del centro (ej. Felipe atiende en Alameda los lunes de 09:00 a 13:00, y en Ñuñoa los lunes de 15:00 a 20:00). La define el Administrador, como en un centro real que asigna turnos. Dentro de esa disponibilidad, cada profesional maneja su agenda (horas exclusivas, decisión 13).
17. **Un profesional no puede tener disponibilidad cruzada entre centros.** El backend lo revisa al guardar y solo responde que ese tramo "está ocupado en otro centro" (ej. "El lunes de 15:00 a 20:00 está ocupado en otro centro"), sin decir cuál ni mostrar nada más, como el "ocupado" de un calendario compartido. Así se evita el cruce sin exponer información de otros centros.
18. **El Administrador también atiende:** es un profesional del centro que además lo gestiona. En el perfil público aparecen todos los Administradores y Profesionales, aunque no tengan disponibilidad; el calendario muestra solo sus horas libres. La Recepcionista no atiende.

### Producto
19. **Recepcionista de solo lectura:** ve la agenda de todo el centro, no modifica nada y no atiende.
20. **Datos del paciente: nombre, teléfono y correo.** En la agenda se ve nombre y teléfono, que es lo útil para contactarlo.
   - **Comentario opcional** (máx. 300 caracteres) para dar contexto, ej. "Es mi primera consulta". Solo lo ven el profesional de la cita y el administrador: la recepcionista no lo necesita y puede contener datos de salud, que la Ley 21.719 considera sensibles.
21. **Teléfono internacional** con selector de país (Chile por defecto), validado con librería y guardado como `+56912345678`.
22. **La URL del centro sigue al nombre:** "Clínica Ñuñoa" → `/centro/clinica-nunoa`. Si dos centros se llaman igual, el segundo termina en `-2`, el tercero en `-3`, y así. Si el centro cambia de nombre, la URL antigua redirige a la nueva.
23. **Se registra qué versión de los TyC aceptó cada paciente y cuándo.**
   - Los TyC nunca se editan: cada cambio crea una versión nueva, y cada cita apunta al texto exacto que se aceptó. Guardar sin cambios no crea versión.
   - La casilla nunca viene marcada y el texto se puede leer antes de aceptar, tanto en el perfil como al agendar.
   - Si el centro cambia los TyC mientras alguien agenda, el backend rechaza la versión anterior y pide aceptar la nueva.
   - Al agendar desde la plataforma no se piden: el paciente no está frente a la pantalla.
   - Los TyC de ejemplo incluyen para qué se usan los datos del paciente y cómo pedir verlos, corregirlos o eliminarlos, en línea con la Ley 21.719.
   - Las fechas de los TyC y de la aceptación se guardan con zona horaria, porque son un registro y no una hora de agenda. Cada navegador las muestra en su hora local.

### Técnicas
24. **PostgreSQL**, porque es la única opción (frente a SQLite y MySQL) que impide cruces de horario desde la base de datos y tiene hosting gratis.
25. **Sesión con cookie** en vez de JWT: el navegador la maneja solo y JavaScript no puede leerla.
26. **El centro actual va en la URL** (`/panel/2/...`), no escondido en la sesión.
27. **Código en inglés; interfaz y documentación en español.**
28. **Frontend y backend se sirven desde un mismo origen**, así no hace falta CORS. En desarrollo el proxy de Vite reenvía `/api` a Flask; en producción Flask entrega el frontend compilado. La cookie de sesión funciona con la configuración segura por defecto y hay un solo despliegue. A cambio, ambos se despliegan juntos.
29. **Las horas disponibles las calcula el backend**: disponibilidad del profesional dentro del horario del centro, sin días cerrados, horas pasadas ni citas en cualquier centro, en bloques según la duración del servicio y hasta 30 días adelante. Al agendar se vuelve a revisar, y si dos pacientes confirman a la vez, PostgreSQL deja pasar solo una cita: el otro recibe "Esa hora se acaba de tomar".

### Diseño
Se toma la línea visual de Encuadrado y se adapta a una herramienta de trabajo. Cada color tiene un propósito:

| Color | Propósito |
|---|---|
| Coral `#f15f51` (el del logo) | Identidad: logo, rombos decorativos, pasos del agendamiento, pantalla de éxito |
| Azul `#1915d1` | Acción: botones, enlaces y elementos seleccionados |
| Neutros (`#0f172a`, `#64748b`, `#e2e8f0`, `#f8fafc`) | Información |
| Verde `#15803d` / rojo `#b91c1c` | Éxito / error |

30. **El coral nunca se usa en textos ni mensajes**, solo en formas de marca, para no confundirlo con un error. Los errores van en un rojo más oscuro y siempre con texto explícito.
31. **Concepto visual "encuadre"**, tomado del nombre de la marca (*encuadrar*: poner algo dentro de un marco). Marcas de esquina coral, como el visor de una cámara, que encuadran lo importante (el formulario de login, la hora elegida). El rombo del logo se usa como cuadrícula de fondo, indicador de pasos y sello de éxito. Así se mantiene la línea de Encuadrado sin copiar su interfaz.
32. **Color y forma por rol**: Administrador azul, Profesional verde y Recepcionista gris (el gris comunica "solo lectura"). Además, el rombo de la marca indica cuánto puede hacer cada rol: lleno (todo), a medias (lo suyo) y vacío (solo mirar). Así el rol se distingue sin depender solo del color, lo que también sirve a personas daltónicas.
33. **Una sola fuente: Inter**, cargada desde el propio proyecto y no desde Google Fonts, para no enviar datos de los usuarios a terceros.
34. **CSS Modules con variables**: CSS común, sin dependencias, y cada color se define una sola vez.
35. **Ilustraciones 3D para personas y centros**, en un mismo estilo (plastilina, fondo lila). Se guardan como WebP de 512 px (menos de 25 KB cada una) y la base guarda solo su ruta. Quien no tiene ilustración muestra sus iniciales en un color fijo según su nombre. En tamaños chicos la imagen se acerca a la cara.
36. **Notificaciones con personalidad**: confeti al guardar o agendar, la hoja del calendario que se arranca al cancelar y un temblor de gelatina en los errores. Si el sistema pide reducir movimiento, solo aparecen, sin animación.
37. **Perfil público de cada profesional** en `/p/<nombre>`, como en Encuadrado. La URL es de la persona y no del centro: quien atiende en dos centros tiene un solo perfil, con sus servicios agrupados por centro. Desde ahí se agenda directo con esa persona.
38. **Portada con dos caminos**: pacientes buscan dónde agendar e integrantes ingresan a la plataforma. Antes, `/` llevaba al login y la vista pública solo se encontraba escribiendo su URL.
    1. Primero "Cómo funciona", después los centros y profesionales con tres filtros que se combinan: área, centro y nombre. La especialidad se filtra por centro, porque una persona puede tener un enfoque distinto en cada uno.
    2. Sin filtros se muestran 6 profesionales y el resto con "Ver todos", para no saturar la página.
    3. El filtro se hace en el navegador porque son pocos datos. Con cientos de centros pasaría al backend, con búsqueda y paginación (mejora futura 13).
39. **Cuentas de ejemplo en el login**: una por rol y una que trabaja en dos centros. Un clic completa el formulario, para evaluar cada caso sin copiar correos. Con 4 centros, la lista completa saturaba el login, así que queda en el [plan](5-plan.md). La selección se define en `backend/app/seed.py`. En un producto real no existirían.
40. **"Recordarme" opcional**: sin marcarlo, la sesión termina al cerrar el navegador (útil en computadores compartidos de un centro); marcado, dura 30 días.
41. **Inicio del panel útil desde el primer momento**: cifras de hoy y de la semana, las próximas citas y accesos rápidos que dependen del rol. Los permisos del rol siguen a la vista, a un costado.
42. **La agenda del centro se puede filtrar** por profesional o "solo mis citas", porque el Administrador también atiende. El filtro queda en la URL y se hace en el navegador: la agenda ya trae esas citas.
43. **Configuración por secciones** con un menú lateral, en vez de una página larga. La sección elegida queda en la URL para volver a ella al recargar.
44. **Un color por profesional en la agenda del centro**, en el calendario y en la lista, con una leyenda. Así se ve de un vistazo quién atiende cada cita. El color sale del id, así que es siempre el mismo en todas las vistas.
45. **Cambiar de centro con un menú** que muestra los otros centros de la persona con su rol en cada uno, en vez de volver a la lista de centros.
46. **Un solo "Volver" y con regla**: aparece en las pantallas que viven dentro de otra y no tienen entrada en el menú (agendar cita, agenda cerrada, el flujo del paciente) y en el login, que no tiene encabezado. Es un mismo componente, con el mismo estilo en todas.
47. **Perfiles públicos con la misma franja de la portada**: ilustración en un marco con las esquinas coral, datos cortos como etiquetas (horario, especialidad, dónde atiende) y servicios con el precio destacado, porque es lo que más se compara.
48. **"Mi perfil" para quien atiende**, donde edita su "Sobre mí". La biografía es de la persona y sale igual en todos sus centros. La especialidad la define el Administrador de cada centro, porque puede ser distinta en cada uno.

---

## Casos borde

| Caso | Qué pasa |
|---|---|
| Dos pacientes eligen la misma hora | El segundo ve "Esa hora se acaba de tomar", las horas se actualizan y sus datos se mantienen |
| Doble clic en "Confirmar" | El botón se desactiva mientras se envía |
| Hora que ya pasó | No se muestra |
| Servicio que no alcanza a terminar antes del cierre | No se muestra esa hora |
| Admin cambia nombre, precio o duración | Las citas existentes mantienen su copia, también al reagendarlas |
| Reagendar una cita de un servicio archivado | Se puede: se ofrecen horas con la duración acordada |
| Reagendar o cancelar una cita que ya empezó | No se puede: la agenda no muestra los botones y el backend lo rechaza |
| Admin elimina un servicio con citas | Se archiva: deja de mostrarse y las citas siguen |
| Admin intenta guardar un servicio sin profesionales | No se guarda: alguien tiene que atenderlo |
| Admin acorta el horario y quedan citas fuera | Las citas se mantienen |
| Admin crea un servicio más largo que cualquier tramo del horario | No se guarda y se explica por qué |
| Admin acorta el horario y un servicio deja de caber | No se guarda el horario y se indica qué servicio no cabe |
| Día cerrado o feriado | Ese día no se ofrecen horas |
| Profesional sin disponibilidad | Aparece en el perfil público; al agendar se indica "No quedan horas en los próximos 30 días" y se sugiere otro profesional o servicio |
| Disponibilidad fuera del horario del centro | No se guarda y se explica por qué |
| Admin acorta el horario del centro | La disponibilidad de los profesionales se recorta sola |
| Admin asigna a Felipe un horario que se cruza con el de otro centro | No se guarda: el tramo "está ocupado en otro centro", sin decir cuál |
| Felipe tiene una cita en Alameda a las 10:00 | Esa hora tampoco se ofrece en Ñuñoa |
| Admin cambia el nombre del centro | La URL cambia y la antigua redirige |
| Dos centros con el mismo nombre | El segundo tiene `-2` al final de su URL |
| Profesional entra a mano a la URL de configuración | "No tienes permiso" con su rol. El backend responde 403 |
| Admin del centro A pide datos del centro B | 403, sin revelar si el centro existe |
| Alguien entra a la URL de un centro al que no pertenece | "No tienes acceso a este centro", sin revelar si existe |
| Sin sesión se abre la URL de un centro | Va al login, y después del login siempre a sus centros: no se recuerda la URL anterior, así nadie cae en un centro que no esperaba |
| Cerrar sesión en un computador compartido | La página se recarga y se borra todo lo del usuario anterior, incluida la página donde estaba |
| Correo con mayúsculas o espacios | Se acepta igual |
| Usuario sin centros | "Todavía no perteneces a ningún centro" |
| Profesional sin horas o centro sin servicios | Mensaje claro, no pantalla vacía |

---

## Mejoras futuras

Por tiempo, el alcance se acotó a lo que pide el enunciado. Esto quedó identificado y fuera a propósito.

### Quedó fuera por tiempo

1. **Crear un centro e invitar a otros profesionales.** Hoy los centros, sus integrantes y sus roles vienen en los datos iniciales. El flujo completo sería:
   1. Cualquier profesional se registra y crea su centro; queda como su Administrador.
   2. Invita a otros profesionales por correo, eligiendo su rol. Al aceptar, se suman al centro (una misma persona puede estar en varios, como Felipe).
   3. El Administrador cambia roles o quita integrantes, sin dejar nunca el centro sin un Administrador.
2. **Fotos y perfil más personalizable.** Hoy las fotos e ilustraciones vienen en los datos iniciales y el profesional solo edita su "Sobre mí".
   1. El profesional sube su foto y completa su perfil: especialidades, galería, modalidad de atención y enlaces.
   2. El Administrador sube la foto del centro y completa sus datos: dirección con mapa, contacto, redes y galería.

### Otras mejoras

3. **Recepcionista con agenda:** en centros reales es quien más agenda.
4. **Reservar la hora unos minutos** mientras el paciente llena sus datos.
5. **Perfil público renderizado en el servidor** para que Google lo indexe.
6. **Sesiones guardadas en la base de datos**, para poder cerrarlas desde el servidor.
7. **Pedir el RUT** cuando se integre la emisión de boletas. Hoy no se usa, así que no se pide.
8. **Desplegar frontend y backend por separado** (ej. frontend en un CDN). Requeriría configurar CORS y cookies entre dominios (`SameSite=None` y HTTPS).
9. **Modalidad de atención** (presencial, online o a domicilio) por servicio.
10. **Evaluaciones de pacientes**, solo de quienes ya se atendieron.
11. **Aceptación de TyC al agendar desde la plataforma**, por ejemplo con un enlace que el paciente confirma después.
12. **Calendario con semanas anteriores**, para revisar citas pasadas o canceladas. Hoy la agenda parte hoy.
13. **Búsqueda y paginación en el backend** para la portada (`/api/public/centers?q=&page=`), cuando haya demasiados centros para enviarlos todos.
14. **Derechos del paciente sobre sus datos (Ley 21.719).** Los TyC de ejemplo dicen que el paciente puede pedir ver, corregir o eliminar sus datos escribiendo al centro, pero hoy la plataforma no tiene cómo hacerlo, y las citas pasadas o canceladas guardan sus datos sin plazo. Faltaría que el Administrador pueda atender esas solicitudes y que los datos de las citas antiguas se anonimicen después de un plazo definido, manteniendo solo lo necesario para la historia de la agenda.
15. **Límite de solicitudes** en el agendamiento público y en el login (por ejemplo, unas pocas reservas por minuto desde una misma IP). Hoy cualquiera podría llenar la agenda de un profesional con reservas falsas o probar contraseñas sin pausa.
