# 1. Enunciado

Texto original de la prueba técnica, sin modificar.

---

Prueba Software Engineer (2026)
Nuestra misión es que todo profesional pueda independizarse, crecer, y triunfar. Nos dimos cuenta de que muchas veces ese crecimiento implica que profesionales se asocien con otros y formen su propio equipo o empresa, por lo que hemos estado desarrollando una versión del producto enfocada en centros médicos.
**En esta prueba tendrás que resolver de forma simplificada el problema de agendamiento y gestión de permisos para centros.**
Para agendar en Encuadrado, los pacientes acceden a un “perfil de agendamiento” que habilitamos para cada profesional cuando se crea una cuenta ([aquí un ejemplo](https://encuadrado.com/p/thomas/)). Por el lado del profesional, existe una variedad de cosas que puede ajustar que afectan lo que se ve en su perfil, y cómo los pacientes interactúan con este (foto de perfil, servicios ofrecidos, precios, descripción, entre otros). Los “servicios” de un profesional son el nombre que toman sus atenciones, como “Sesión psicológica”, “Consulta nutricional” o “Terapia de parejas”, por decir algunos.
En el caso de centros, sucede que varios profesionales ofrecen distintos servicios, entonces el paciente tiene que tener claro qué servicio está agendando y con quién se quiere atender. Además, por el lado del centro, solo los administradores deberían poder cambiar qué cosas se muestran en su perfil público, y no cualquier integrante del centro.
Debes resolver estos problemas con **una aplicación web** que contenga al menos 2** **dimensiones**: **
- **Plataforma para profesional del centro: **es la plataforma para profesionales, donde realizan los ajustes a sus servicios y a sus perfiles. La vista cambia dependiendo de los permisos que tenga su cuenta del centro.
- **Vista del paciente/pública:** es el perfil público asociado al centro, donde el paciente elige el profesional, el servicio, y la hora con quién se quiere atender.
### 1. Plataforma para el profesional:
> 💡 **Requisitos mínimos**
  ▸ Ingresar con usuario y contraseña
    - Se tiene que poder hacer login y logout a través de la aplicación para cambiar entre cuentas del centro y poder evaluar qué ve cada profesional (los usuarios y contraseñas puedes fijarlos tú). El usuario es el correo del profesional.
    - Si se intenta acceder a alguna vista sin estar identificado, debería ser redirigido a la sección de login.
  ▸ Manejo de permisos
    Deben existir a lo menos 3 categorías de roles para los integrantes (debe existir por lo menos 1 usuario de cada tipo para poder evaluar todos los roles):
    - **Administrador**: puede hacer de todo en el centro. Este es a su vez un profesional más que realiza atenciones.
    - **Miembro**: solo puede interactuar con sus propios agendamientos del centro, pero no puede hacer ajustes de lo que ofrece el centro.
    - **Limitado**: no puede hacer ninguna acción que haga cambios en la página, es solo a modo de visualización.
    Los nombres de estos roles quedan a discreción tuya —estas son solo sugerencias— y deben ser visibles al usuario una vez ingresado para saber qué tipo de cuenta/asiento tiene (piensa en cuando te comparten un documento en modo solo-lectura o con permisos de edición). Puedes agregar otro tipo de roles que te parezcan pertinentes.
    ▸ Restricción de accesos
      - Si tu aplicación separa backend de frontend, cada uno debe manejar qué pasa cuando intentas acceder a un recurso para el que no tienes permiso
      - La identificación de cada usuario es algo que debes resolver tú como quieras, pero no estamos evaluando la seguridad del método de autenticación elegido.
    En los próximos puntos no siempre se especifica qué rol debe poder hacer qué acción, sino que deberías deducirlo a partir de estas descripciones.
  ▸ Poder ver los agendamientos
    - Como profesional quisiera poder ver qué pacientes han agendado conmigo y como administrador de centro quisiera poder ver qué integrantes del centro están atendiendo a cuáles pacientes.
    - Un agendamiento debe quedar correctamente identificado con lo mínimo necesario: 
      - El paciente (piensa qué es más útil ver entre su nombre, teléfono, correo u otros)
      - Cuándo es la atención
      - Qué servicio es el que agendó
      - Con quién agendó (¿tiene sentido esto si solo puedo ver mi propia agenda?)
    - La forma de presentar la información queda a disposición tuya
  ▸ Configuraciones del centro
    - Se debe poder cambiar las cosas que se muestran en el perfil del centro:
      - Nombre del centro
      - Pequeña descripción de máximo 400 caracteres de largo
      - Horario de atención del centro (puedes asumir que todos los días son iguales y solo hay que especificar hora de comienzo y hora de término)
      - Los servicios ofrecidos
    - Servicios ofrecidos:
      - Asume que los servicios son ofrecidos por todos los profesionales del centro.
      - Un servicio queda definido por su nombre, precio (en CLP) y duración.
        - Por simplicidad puedes asumir la misma duración para todos los servicios, pero debe ser modificable.
      - Se debería poder agregar, eliminar y editar un servicio.
      - Puedes comenzar con servicios de base al inicializar la aplicación
  **Requisitos deseables**
  ▸ Reagendamiento y cancelación
    - Como profesional debería poder reagendar o cancelar una hora si es que no voy a poder atender al paciente en el horario original que habíamos acordado.
  ▸ Poder agregar un agendamiento
    Muchos profesionales tienen “agenda cerrada” lo que significa que ellos mismos prefieren agendar a sus pacientes en vez de que se agenden solos en cualquier horario. Otros prefieren una mezcla de ambas modalidades. Al agendar se debe elegir:
    - Para cuándo es la atención
    - En qué servicio
    - Con qué profesional
    - Datos del paciente
  ▸ Poder ver la agenda en formato calendario
    - La disposición de la información tiene más sentido si está en forma de calendario, aunque no es necesario para cumplir con los requisitos funcionales
### 2. Vista del paciente (perfil de agendamiento del centro):
> 💡 **Requisitos mínimos**
  - La url debería depender del nombre del centro y ser accesible sin autenticación
  - Se deben poder ver los datos básicos del centro como nombre, descripción, profesionales que atienden en el centro y servicios ofrecidos
  ▸ Proceso de agendamiento
    1. Como paciente quizás quiero elegir primero el servicio que deseo agendar o bien tengo claro con quién quiero atenderme porque me recomendaron un profesional (esto es un problema real que tuvimos que resolver)
      - Debería poder comenzar el flujo de agendamiento eligiendo en cualquiera de las dos categorías
    1. Luego debería elegir la categoría restante del par anterior. Por ejemplo, elijo servicio → luego elijo el profesional con el que me quiero atender.
    1. A continuación veo las horas disponibles para el servicio con ese profesional:
      - Por simplicidad considera que todo debe suceder dentro de cierto mes (puede ser el mes actual o el siguiente). También puedes olvidarte del manejo de zonas horarias. Si la oferta de horas es demasiada, puedes reducirla como estimes conveniente para no agobiar visualmente al paciente.
      - Los horarios disponibles deberían depender de la duración del servicio, del horario de atención del centro, y de que el profesional no tenga agendamientos previos en ese espacio de tiempo.
      - Se selecciona una hora disponible para avanzar al siguiente paso
    1. Último paso: ingresar mis datos como paciente.
      1. A lo menos el sistema debería solicitarme: nombre, correo y teléfono (¿será importante algún otro dato?)
      1. Al confirmar mis datos debería llegar a una pantalla de éxito, o bien el sistema me debería indicar si me falta algún dato o está erróneo.
      1. No es necesario gatillar alguna comunicación hacia el paciente, asume que recordará los detalles de la hora que agendó.
  **Requisitos deseables**
  ▸ Términos y condiciones
    - Muchos profesionales tienen términos y condiciones (TyC) para sus atenciones. Algunos especifican que solo tratan adultos, o bien que no harán devoluciones en caso de inasistencias. 
    - El sistema debería requerir que el paciente acepte los TyC del centro para poder realizar el agendamiento y debería poder leer cuáles son.
    - Para ello también podría ser necesario agregar una sección para modificar estos TyC en la plataforma para profesionales.
    - Quizás podría ser útil que te guíes por la nueva Ley de Protección de Datos personales

> 💡 **Consideraciones**
  - Puedes inventar todos los datos. Si usas nombres realistas será más fácil evaluar el trabajo.
  - Puedes usar el stack tecnológico que quieras y apoyarte con IA para cualquier cosa.
    - Lo importante es que comprendas a cabalidad tu código, porque te podremos hacer preguntas sobre cualquier parte del entregable.
    - Si decides entregarle toda esta página a una IA queda a tu criterio. Queremos que nos puedas explicar las decisiones para elegir las relaciones del modelo de datos, el stack, qué otras alternativas consideraste, y en general que nos puedas explicar por qué el producto que construiste funciona así y no de otra manera. Piensa en la experiencia del profesional y del paciente.
  - Toda necesidad de almacenamiento de datos basta con suplirla de modo local y efímero (e.g., local storage en navegadores, variables fijas en el backend). 
No hay problema si asumes valores iniciales para los datos, que se reinicializan cada vez que se despliega la aplicación web, pero los cambios una vez levantado el repositorio sí deberían mantenerse mientras dure la sesión.
  - El diseño no es un punto esencial de la evaluación, pero sí suma puntos. El layout debe tener sentido. El uso de color no nos importa a no ser que tenga un propósito. Ten en cuenta que un diseño funcional hace que toda la experiencia sea mejor para el evaluador.
  - Disclaimer: toda la tarea aborda áreas del producto ya desarrolladas, entonces no te preocupes que no usaremos tu tarea para nada más que para evaluarte.
### Bonus
> 💡 
  **Soporte para varios centros**
  - En Encuadrado damos la posibilidad a cualquier usuario para que conforme su centro. Si te fijas, la tarea está pensada para todo lo que tiene que pasar para integrantes y pacientes de un solo centro/equipo. Para cumplir con este bonus tu aplicación debe considerar dos o más centros distintos con varios tipos de integrantes en cada uno.
  - Ten en cuenta los permisos de personas que pertenecen a centros distintos. Si un usuario es administrador de un centro, no por eso debería poder modificar las configuraciones de un centro distinto del que pertenece.
> 💡 **Utilizar una base de datos ****hosteada**** en la web**
  - Puedes elegir guardar la información en una base de datos externa, tal que la aplicación recuerde los cambios efectuados independiente de quién levante el repositorio.
---
### Entregable
- El proyecto debe subirse a un repositorio público (GitHub, Bitbucket, GitLab, o la plataforma que prefieras)
  - Procura hacer commits significativos (mejor aún si son conventional commits)
  - Si quieres además desplegar el proyecto en un hosting externo para probarlo online, bienvenido sea.
- En el README del proyecto se deben incluir todas las instrucciones necesarias para el setup del proyecto (build, compile, dist, etc.) y poder revisar el funcionamiento.
  - Sería ideal si para cada requisito nos dices en no más de 2-3 líneas cómo lo cumpliste. Esto de todas formas lo comprobaremos mirando y probando tu aplicación.
  - Sección opcional: escribe en tus propias palabras (sin IA) las 3 decisiones/features del producto que construiste que sientas que destacan más alguna de las cualidades que estamos evaluando (ya sean técnicas o de gusto/producto/diseño/intuición).
  - Si tuviste que hacer algún supuesto importante en base al enunciado lo puedes dejar por escrito, aunque el proyecto debería entenderse por sí solo. El texto del readme es solo una oportunidad para captar nuestra atención.
  - **A propósito no especificamos qué debería pasar en todos los casos posibles: simplemente toma una decisión razonable respecto a qué debería hacer el producto.**
    - Por ejemplo: es decisión tuya si algo debe ser una vista (url) nueva o una sección diferente de la misma página.
- Enviar correo **a ****[people@encuadrado.com](mailto:people@encuadrado.com)**** con copia a ****[martin@encuadrado.com](mailto:martin@encuadrado.com)**** y ****[rocio@encuadrado.com](mailto:rocio@encuadrado.com)****, **con el asunto `[Prueba Software Engineer] Encuadrado - {Nombre y apellido del candidato}` con URL del repositorio y/o proyecto con todos los links correspondientes, y los accesos necesarios. 
- El tiempo límite para la entrega del proyecto es de 72 hrs.
  - Sabemos que la prueba es extensa. No esperamos que alcances a terminar la tarea con todos los bonus en este tiempo. Por favor muéstranos lo que alcanzaste a hacer, para nosotros es valioso ver qué tareas priorizaste y qué tan funcional es lo que sí alcanzaste a desarrollar. Estamos evaluando en gran medida tu criterio de priorización, la idea no es que te desveles por terminar hasta el último adicional.
  - Esto no es como la universidad en que hay que terminar la tarea completa antes de subirla al buzón. Piensa en esta foto:

    [image] attachment:0d0e3f16-da8b-4424-8f4b-c888c093611d:image.png
¿Quieres destacar?
> 💡 
  Esta sección no tiene que ver con los requisitos del anuncio de trabajo, sino con los deseables. Aquí nos puedes demostrar que estás atento/a a lo que necesita el usuario y no solo a lo técnico.
  - Elige una aplicación de celular conocida que creas que le falta un comportamiento o feature específico, o simplemente un bug que quieras arreglar.
    - Crea un prototipo muy, pero muy simple que implemente o muestre eso. No nos importa el backend ni el funcionamiento por detrás. Puede ser un PowerPoint, un artifact de Claude, una secuencia de fotos, o un frontend hardcodeado. 
  - Da lo mismo lo que hagas, lo importante es esto: debe estar basado en una conversación o situación real con un usuario de esa aplicación, o un potencial usuario.
    - Puede ser tu mamá, un amigo, un hermano, etc. Puedes ser tú mismo, pero valoramos más que satisfagas la necesidad de un tercero.
    - Cuéntanos acerca de la conversación que dio a lugar a ese cambio y qué es lo que implementaste.
    - Si es difícil de probar el cambio, nos puedes grabar un Loom mostrando cómo funciona (si dura más de 2 minutos el video, no lo abriremos).
  - El formato de entrega es libre (si quieres inclúyelo como link al readme de la tarea)
  
  ▸ Ejemplo:
    Mi papá tiene 2 números en su celular, y muchas veces llama a sus amigos y familiares desde el número que se compró para su WhatsApp Business (es un caso real). Nos ha pasado que cuando llama a la familia nos aparece un número desconocido y no le contestamos. Yo ya agregué su número secundario, pero siempre le pasa lo mismo las primeras veces que llama con su número nuevo al resto de la familia.
    - Le he mostrado dónde está el ajuste para escoger el número, pero está muy escondido y se le vuelve a cambiar cuando cambia/llama entre WhatsApp y WhatsApp Business.
    - Una solución posible podría ser un ajuste de que sus favoritos siempre utilicen su número principal independiente de cuál tenía seleccionado en ese momento. Que se ajusta una vez con un toggle y listo. El entregable de esto podrían ser unas 2 o 3 pantallas de su celular con el nuevo ajuste, generadas con IA, con un pequeño texto explicando por qué se resolvería el problema, y qué evidencia me diría de que funcionó el arreglo en unas 2-3 semanas.




