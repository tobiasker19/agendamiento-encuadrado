# Agendamiento para centros médicos

Prueba técnica para Encuadrado: agendamiento y gestión de permisos para centros de salud con varios profesionales.

La aplicación tiene dos partes:

1. **Plataforma para integrantes del centro**, con login. Lo que cada persona ve y puede hacer depende de su rol en ese centro.
2. **Vista pública**, sin login. El paciente elige centro, servicio, profesional y hora, y agenda dejando sus datos.

---

## Probarla en línea

**https://agendamiento-u10a.onrender.com**

- Está en el plan gratis de Render: si nadie la usó en los últimos 15 minutos, **la primera carga tarda entre 30 y 50 segundos** mientras el servidor despierta. Después responde normal.
- **La base de datos está en la nube (Neon), así que esta versión en línea es la que recuerda los cambios.** Lo que cualquier persona agende, edite o cancele aquí queda guardado y lo ven todos los que entren después, sin importar quién la use ni desde dónde.
- Si se levanta el repositorio en local (ver [Cómo levantarlo en local](#cómo-levantarlo-en-local)), se usa una base PostgreSQL propia en Docker con los mismos datos iniciales, pero no comparte los cambios con la versión en línea.

### Cuentas de prueba

Contraseña de todas: **`clave123`**. En el login, un clic en una cuenta de ejemplo completa el formulario.

| Para probar | Persona | Correo |
|---|---|---|
| Administrador | Camila Rojas | camila.rojas@centroalameda.cl |
| Profesional | Matías Fernández | matias.fernandez@centroalameda.cl |
| Recepcionista (solo lectura) | Carolina Pérez | carolina.perez@centroalameda.cl |
| Varios centros (Profesional en uno, Administrador en otro) | Felipe Araya | felipe.araya@kinenunoa.cl |

Hay 4 centros y 15 cuentas en total. La lista completa está en el [plan](docs/5-plan.md).

---

## Cómo se cumple cada requisito

### Plataforma del profesional (mínimos)

| Requisito | Cómo se cumple |
|---|---|
| Login y logout | Login con correo y contraseña, y "Cerrar sesión" en la cabecera. La sesión es una cookie firmada de Flask. Opcional: "Recordarme" por 30 días. |
| Redirigir al login sin sesión | Cualquier ruta de `/panel` sin sesión lleva al login. El backend responde 401 a toda petición privada. |
| Al menos 3 roles, visibles | **Administrador** (todo en el centro, y también atiende), **Profesional** (solo sus citas) y **Recepcionista** (ve la agenda del centro, sin editar). El rol se muestra siempre junto al nombre del centro; la recepcionista ve además "Solo lectura". |
| Restricción en frontend y backend | El menú y los botones dependen de los permisos del rol. Si alguien escribe la URL a mano, ve "No tienes permiso". El backend revisa cada permiso por centro y responde 403, así que el frontend no es la única barrera. |
| Ver los agendamientos | El Profesional ve sus citas; Administrador y Recepcionista, las de todo el centro, con filtro por profesional. Cada cita muestra paciente (nombre y teléfono), fecha y hora, servicio y, en la agenda del centro, con quién es. En lista o en calendario semanal. |
| Configurar el perfil del centro | Nombre, descripción (máximo 400 caracteres) y horario. El horario va por día, con tramos (por ejemplo, pausa de almuerzo) y días cerrados. Cambiar el nombre cambia la URL y la anterior redirige. |
| Servicios | Crear, editar y eliminar. Cada servicio tiene nombre, categoría, precio en CLP, duración propia y qué profesionales lo ofrecen. Si un servicio tiene citas futuras, se archiva en vez de borrarse, para no perderlas. |

### Vista pública (mínimos)

| Requisito | Cómo se cumple |
|---|---|
| URL según el nombre del centro, sin login | `/centro/centro-integral-alameda`. Además, cada profesional tiene su propio perfil en `/p/<nombre>`, como en Encuadrado. |
| Datos del centro | Nombre, descripción, horario, profesionales con su especialidad y servicios agrupados por categoría con precio y duración. |
| Empezar por servicio **o** por profesional | El flujo de agendar parte con las dos opciones y después pide la que falta. Desde el perfil se puede entrar directo con un servicio o un profesional ya elegido. |
| Horas disponibles | Las calcula el backend para los próximos 30 días: duración del servicio, horario del centro, disponibilidad del profesional, días cerrados y citas existentes, incluidas las que tenga en **otro** centro. |
| Datos del paciente | Nombre, correo y teléfono (validado, con código de país), más un comentario opcional. |
| Éxito o error | Pantalla de confirmación con el resumen de la cita, o el aviso junto al campo que falta o está mal. Si dos pacientes toman la misma hora a la vez, solo uno lo logra y al otro se le pide elegir otra: la base de datos impide citas cruzadas. |

### Deseables

| Requisito | Cómo se cumple |
|---|---|
| Reagendar y cancelar | Desde cada cita. Al reagendar solo se ofrecen horas realmente libres y nunca la misma hora. Quien puede hacerlo depende del rol. |
| Agendar desde la plataforma | Se elige profesional, servicio, hora y datos del paciente. Incluye la **agenda cerrada**: horas que el profesional se reserva para agendar él mismo y que no aparecen en el perfil público. |
| Agenda en calendario | Vista semanal, con un color por profesional y su leyenda. Al elegir una cita se ve su detalle, con reagendar y cancelar. |
| Términos y condiciones | El Administrador los edita y quedan versionados. El paciente los lee y debe aceptarlos para agendar; la cita guarda qué versión aceptó y cuándo. Los de ejemplo incluyen el uso de datos personales (Ley 21.719). |

### Bonus

| Requisito | Cómo se cumple |
|---|---|
| Varios centros | 4 centros, con todos los roles en cada uno. El rol vive en la relación persona–centro: Felipe es Profesional en uno y Administrador en otro. Ser Administrador de un centro no da ningún permiso sobre otro. |
| Base de datos en la web | PostgreSQL en Neon. La aplicación está desplegada en Render. |

### Además

- **Portada** en `/` con "Cómo funciona" y filtros por área, centro y profesional.
- **Inicio del panel** con las citas de hoy y la semana, y accesos rápidos según el rol.
- **"Mi perfil"** para que cada profesional edite su "Sobre mí".
- **Notificaciones animadas** al guardar, agendar, cancelar y en errores. Respetan la preferencia de reducir movimiento.
- Ilustraciones de personas y centros, con iniciales cuando no hay imagen.

---

## Supuestos

1. **Los centros, integrantes y roles vienen en los datos iniciales.** El enunciado permite fijar usuarios y contraseñas, y no pide crear centros ni invitar integrantes. En un producto real, cualquier profesional crea su centro, queda como su Administrador e invita a otros profesionales eligiendo su rol, sin dejar nunca el centro sin Administrador. Por tiempo quedó fuera, junto con subir fotos y personalizar más los perfiles; ambos están detallados en [mejoras futuras](docs/3-decisiones.md#mejoras-futuras).
2. **Se muestran los próximos 30 días** para agendar, en vez de "el mes actual": a fin de mes casi no quedarían horas.
3. **Sin zonas horarias**, como permite el enunciado.
4. **No se envían correos al paciente**, como permite el enunciado.
5. **Los datos iniciales se cargan solo si la base está vacía.** Así los cambios no se pierden al reiniciar o desplegar.

---

## Tres decisiones destacadas

<!-- Sección escrita por el autor, sin IA, como pide el enunciado. -->

1. Identifiqué un problema, el cual era, que si un administrador borraba algún servicio o le cambiaba el precio al servicio, las citas que existían ya tomadas podían apuntar a algo que ya no existiría y habría problemas de inconsistencia e integridad en la información. Por lo que se optó por archivar el servicio si es eliminado, esto implica que evidentemente el servicio deja de ofrecerse, pero el paciente que ya agendó se le respeta lo pactado en el momento y en caso de que se modifique algo del servicio se guarda una copia de la reserva de este y se le sigue respetando al paciente lo pactado, esto se decide así dado que no es admisible perder una cita y es importante respetar el servicio que se le ofreció al paciente en ese momento.

2. Existe un problema que le denominé "desorden visual" esto debido a que ingresar directamente al login y tener que conocer las rutas para acceder a un profesional o centro resulta una experiencia mala y confusa, es por esto, que decidí desarrollar un home, explicativo, que le permite al usuario/paciente entender qué debe hacer y cómo llegar a su centro, servicio o profesional y para que el profesional/admin acceda directamente a su panel. Lo bueno de este home es que es dinámico, así que si agregan nuevos profesionales, centros o áreas se agregan al home automáticamente.

3. Un problema importante es el típico de las transacciones y este tiene que ver con el cruce de citas, es similar al problema de compras de productos, ¿quién lo obtiene finalmente? No basta solo con verificar que esté libre la hora y guardar, ya que podría suceder que se gatillen al mismo tiempo ambas acciones, es por esto, que se creó una regla que vive dentro de PostgreSQL, un ExcludeConstraint específicamente, el cual impide que dos citas confirmadas del mismo profesional se crucen, si llega a suceder, la bd solo deja pasar a uno y a la otra el backend le indica que debe tomar otra hora porque esa ya ha sido tomada. La regla se aplica por profesional y no por centro, esto debido a que hay casos en donde hay profesionales que pueden estar en más de un centro y que tampoco se crucen sus horarios.

---

## Prototipo: mejora a una app conocida

**Prototipo:** https://claude.ai/artifact/SDELFMugDuZkiBfAWbe6VK

**La conversación.** Un amigo, ingeniero comercial, usa la app de Banco de Chile. Me contó que hay gestiones de sus seguros que no se pueden hacer desde la app y lo mandan a la página web, y que para otras cosas tiene que usar apps aparte, que además son lentas. Le pasa seguido y, como "así funciona", no puede hacer nada para evitarlo. Su pregunta era simple: ¿por qué no está todo centralizado en la app?

A partir de eso propuse dos cambios: llevar a la app las gestiones que hoy obligan a ir a la web, y reemplazar la app de claves por algo como un certificado digital en el mismo celular, para no tener que salir a autorizar.

**Qué implementé.** Un celular simulado con dos trámites, cada uno en su versión de hoy y en la propuesta:

- **Certificado del seguro.** Hoy: la app te manda a la web, hay que iniciar sesión de nuevo y buscar entre menús hechos para computador. Propuesta: la gestión está en la app y el certificado se genera ahí mismo.
- **Aprobar una transferencia.** Hoy: hay que abrir una app de claves aparte, ingresar el PIN y volver. Propuesta: el celular queda registrado como dispositivo de confianza y se aprueba con la huella. Siguen siendo dos factores: el celular registrado y la huella.

Al lado del celular se ven en vivo los toques, las apps usadas, el tiempo y el recorrido, para comparar las dos versiones. Un borde naranjo indica dónde tocar. Los nombres son genéricos y los tiempos de carga, simulados.

**Cómo sabría que funcionó en 2–3 semanas.**

- Con mi amigo: cuántas veces al mes tiene que ir a la web o a otra app. Debería quedar en cero.
- En el banco: menos personas que pasan de la ficha del seguro a la web, menos transferencias abandonadas en el paso de autorización, y que quienes activan el dispositivo de confianza lo sigan usando.
- Señal de alerta: si la gente sigue yendo a la web, falta alguna gestión en la app. Si casi nadie activa el dispositivo de confianza, hay un problema de confianza que resolver.

---

## Cómo levantarlo en local

Requisitos: Docker (abierto), [uv](https://docs.astral.sh/uv/) y Node 22. No hace falta instalar Python: uv descarga la versión que pide el proyecto (3.12 o superior).

```bash
git clone https://github.com/tobiasker19/agendamiento-encuadrado.git
cd agendamiento-encuadrado

# Base de datos (PostgreSQL 16 en Docker, puerto 5434)
docker compose up -d

# Backend (http://127.0.0.1:5000)
cd backend
cp .env.example .env       # en cmd de Windows: copy .env.example .env
uv sync
uv run flask db upgrade
uv run flask seed          # carga los datos iniciales si la base está vacía
uv run flask run

# Frontend (http://localhost:5173), en otra terminal
cd frontend
npm install
npm run dev
```

Luego se abre http://localhost:5173 y se entra con cualquiera de las [cuentas de prueba](#cuentas-de-prueba) (contraseña `clave123`). En desarrollo, Vite reenvía las llamadas `/api` a Flask, así que ambos deben estar corriendo.

- `uv run flask seed --reset` borra todo y vuelve a los datos iniciales.
- Tests del backend: `uv run pytest` dentro de `backend/` (152 tests; usan una base aparte en Docker).
- Revisión del frontend: `npm run lint` y `npm run build` dentro de `frontend/`.
- Todo lo anterior, más las migraciones aplicadas desde cero, corre en GitHub Actions en cada Pull Request ([`ci.yml`](.github/workflows/ci.yml)).

## Despliegue

- **Render** (plan gratis, región Virginia): construye la imagen del [`Dockerfile`](Dockerfile) según [`render.yaml`](render.yaml). Flask sirve la API y el build de React desde un mismo dominio, así que no hace falta CORS y la cookie de sesión funciona directo.
- Cada despliegue aplica las migraciones, carga los datos iniciales solo si la base está vacía y levanta el servidor con gunicorn.
- Se despliega solo con cada merge a `main`.
- **Neon** (PostgreSQL 16, misma región). Su URL va en la variable `DATABASE_URL` de Render; la `SECRET_KEY` la genera Render.

## Stack

- **Backend:** Flask, SQLAlchemy, Alembic y PostgreSQL. Pytest para los tests.
- **Frontend:** React 19, TypeScript, Vite, React Router y TanStack Query. CSS Modules con variables de diseño.

## Documentación

Se lee en orden:

1. [Enunciado](docs/1-enunciado.md): qué pide la prueba.
2. [Requisitos](docs/2-requisitos.md): mínimos, deseables, bonus y supuestos.
3. [Decisiones](docs/3-decisiones.md): qué se decidió y por qué, casos borde y mejoras futuras.
4. [Arquitectura](docs/4-arquitectura.md): modelo de datos, endpoints y rutas.
5. [Plan](docs/5-plan.md): iteraciones, avance y todas las cuentas de prueba.
