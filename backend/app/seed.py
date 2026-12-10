"""Datos iniciales: 4 centros con todos los roles, horarios, servicios y una persona que atiende en dos de ellos.

Los datos están escritos como tablas al inicio del archivo, para leerlos y cambiarlos sin tocar la lógica.
"""

from datetime import date, time, timedelta

import click
from werkzeug.security import generate_password_hash

from app import clock, db
from app.appointments.availability import available_slots
from app.appointments.booking import create_appointment
from app.appointments.models import Appointment
from app.auth.models import User, user_slug
from app.centers.models import Center, CenterSlug, CenterTerms, Membership, Role
from app.schedules.models import Availability, CenterClosure, CenterHours, ReservedHours
from app.services.models import Service, service_professionals
from app.slug import slugify

PASSWORD = "clave123"

# Días de la semana, igual que date.weekday() de Python.
MON, TUE, WED, THU, FRI, SAT, SUN = range(7)
WEEKDAYS = (MON, TUE, WED, THU, FRI)

ALAMEDA = "Centro Integral Alameda"
NUNOA = "Clínica Kinésica Ñuñoa"
PROVIDENCIA = "Centro Médico Providencia"
MAIPU = "Clínica Dental Maipú"

CAMILA = "camila.rojas@centroalameda.cl"
MATIAS = "matias.fernandez@centroalameda.cl"
CAROLINA = "carolina.perez@centroalameda.cl"
FELIPE = "felipe.araya@kinenunoa.cl"
IGNACIO = "ignacio.vera@kinenunoa.cl"
DANIELA = "daniela.torres@kinenunoa.cl"
TOMAS = "tomas.silva@correo.cl"
VALENTINA = "valentina.munoz@cmprovidencia.cl"
SEBASTIAN = "sebastian.herrera@cmprovidencia.cl"
CATALINA = "catalina.soto@cmprovidencia.cl"
JAVIERA = "javiera.lagos@cmprovidencia.cl"
RODRIGO = "rodrigo.fuentes@dentalmaipu.cl"
FERNANDA = "fernanda.castillo@dentalmaipu.cl"
DIEGO = "diego.navarro@dentalmaipu.cl"
PAULA = "paula.contreras@dentalmaipu.cl"

CENTERS = {
    ALAMEDA: {
        "description": (
            "Centro de salud integral en Santiago Centro. Medicina general, psicología y kinesiología "
            "en un mismo lugar, con profesionales que trabajan en equipo."
        ),
        # (días, tramos). Dos tramos en un día = pausa para almorzar. Domingo sin tramos = cerrado.
        "hours": [
            (WEEKDAYS, [("09:00", "13:00"), ("14:00", "19:00")]),
            ((SAT,), [("09:00", "13:00")]),
        ],
        # (categoría, nombre, precio en CLP, duración en minutos, quiénes lo ofrecen)
        "services": [
            ("Medicina general", "Consulta de medicina general", 25000, 30, [CAMILA]),
            ("Medicina general", "Control de exámenes", 18000, 20, [CAMILA]),
            ("Psicología", "Sesión de psicología", 35000, 50, [MATIAS]),
            ("Kinesiología", "Sesión de kinesiología", 28000, 45, [FELIPE]),
            # Gratis y ofrecido por dos profesionales.
            ("Primera visita", "Evaluación inicial", 0, 20, [CAMILA, MATIAS]),
        ],
    },
    NUNOA: {
        "description": (
            "Clínica de kinesiología en Ñuñoa. Rehabilitación de lesiones, kinesiología deportiva "
            "y evaluación inicial sin costo."
        ),
        "hours": [
            (WEEKDAYS, [("08:00", "13:00"), ("14:00", "20:00")]),
            ((SAT,), [("09:00", "14:00")]),
        ],
        "services": [
            ("Kinesiología", "Evaluación kinésica", 0, 30, [FELIPE, IGNACIO]),
            ("Kinesiología", "Sesión de kinesiología", 28000, 45, [FELIPE, IGNACIO]),
            ("Kinesiología deportiva", "Rehabilitación deportiva", 32000, 60, [IGNACIO]),
            ("Kinesiología deportiva", "Vendaje funcional", 15000, 20, [FELIPE]),
        ],
    },
    PROVIDENCIA: {
        "description": (
            "Centro médico familiar en Providencia. Pediatría, nutrición y dermatología para toda la familia, "
            "con horarios de mañana y tarde."
        ),
        "hours": [
            (WEEKDAYS, [("09:00", "13:00"), ("14:00", "19:00")]),
            ((SAT,), [("09:00", "13:00")]),
        ],
        "services": [
            ("Pediatría", "Consulta pediátrica", 30000, 30, [VALENTINA]),
            ("Pediatría", "Control niño sano", 26000, 30, [VALENTINA]),
            ("Nutrición", "Consulta nutricional", 30000, 45, [SEBASTIAN]),
            ("Nutrición", "Control nutricional", 20000, 30, [SEBASTIAN]),
            ("Dermatología", "Consulta dermatológica", 40000, 30, [CATALINA]),
            ("Dermatología", "Revisión de lunares", 35000, 20, [CATALINA]),
        ],
    },
    MAIPU: {
        "description": (
            "Clínica dental en Maipú. Odontología general, ortodoncia y atención para niños, "
            "con evaluación de ortodoncia sin costo."
        ),
        "hours": [
            (WEEKDAYS, [("10:00", "14:00"), ("15:00", "20:00")]),
            ((SAT,), [("10:00", "14:00")]),
        ],
        "services": [
            ("Odontología general", "Consulta odontológica", 15000, 30, [RODRIGO]),
            ("Odontología general", "Limpieza dental", 25000, 45, [RODRIGO, DIEGO]),
            ("Ortodoncia", "Evaluación de ortodoncia", 0, 30, [FERNANDA]),
            ("Ortodoncia", "Control de brackets", 20000, 30, [FERNANDA]),
            ("Odontopediatría", "Atención dental infantil", 22000, 30, [DIEGO]),
        ],
    },
}

# Feriados en que cierran todos los centros: (mes, día, motivo). Se usa la próxima fecha, así nunca quedan en el pasado.
CLOSURES = [(12, 25, "Navidad"), (1, 1, "Año Nuevo")]

# (nombre, correo, {centro: (rol, especialidad)}). La recepcionista no atiende, así que no tiene especialidad.
USERS = [
    ("Camila Rojas", CAMILA, {ALAMEDA: (Role.ADMIN, "Medicina general")}),
    ("Matías Fernández", MATIAS, {ALAMEDA: (Role.PROFESSIONAL, "Psicología")}),
    ("Carolina Pérez", CAROLINA, {ALAMEDA: (Role.RECEPTIONIST, "")}),
    # La especialidad va por centro: Felipe tiene un enfoque distinto en cada uno.
    ("Felipe Araya", FELIPE, {ALAMEDA: (Role.PROFESSIONAL, "Kinesiología"), NUNOA: (Role.ADMIN, "Kinesiología deportiva")}),
    ("Ignacio Vera", IGNACIO, {NUNOA: (Role.PROFESSIONAL, "Kinesiología")}),
    ("Daniela Torres", DANIELA, {NUNOA: (Role.RECEPTIONIST, "")}),
    ("Valentina Muñoz", VALENTINA, {PROVIDENCIA: (Role.ADMIN, "Pediatría")}),
    ("Sebastián Herrera", SEBASTIAN, {PROVIDENCIA: (Role.PROFESSIONAL, "Nutrición")}),
    ("Catalina Soto", CATALINA, {PROVIDENCIA: (Role.PROFESSIONAL, "Dermatología")}),
    ("Javiera Lagos", JAVIERA, {PROVIDENCIA: (Role.RECEPTIONIST, "")}),
    ("Rodrigo Fuentes", RODRIGO, {MAIPU: (Role.ADMIN, "Odontología general")}),
    ("Fernanda Castillo", FERNANDA, {MAIPU: (Role.PROFESSIONAL, "Ortodoncia")}),
    ("Diego Navarro", DIEGO, {MAIPU: (Role.PROFESSIONAL, "Odontopediatría")}),
    ("Paula Contreras", PAULA, {MAIPU: (Role.RECEPTIONIST, "")}),
    ("Tomás Silva", TOMAS, {}),  # Sin centro, para probar ese caso.
]

# Cuentas de ejemplo del login: una por rol y una que trabaja en dos centros. La lista completa está en docs/5-plan.md.
DEMO_ACCOUNTS = [
    (CAMILA, "Administrador", "Configura el centro y ve toda su agenda."),
    (MATIAS, "Profesional", "Ve y gestiona solo sus propias citas."),
    (CAROLINA, "Recepcionista", "Ve la agenda del centro, sin editar."),
    (FELIPE, "Varios centros", "Profesional en Alameda y administrador en Ñuñoa."),
]

# "Sobre mí" del perfil público de quienes atienden.
BIOS = {
    CAMILA: (
        "Médica cirujana con más de 12 años en atención primaria. Me gusta explicar con calma cada diagnóstico "
        "y acompañar a mis pacientes en sus controles, desde la prevención hasta el seguimiento de enfermedades crónicas."
    ),
    MATIAS: (
        "Psicólogo clínico con enfoque cognitivo-conductual. Trabajo con adultos y jóvenes en ansiedad, estrés y "
        "procesos de cambio, en un espacio cercano y sin juicios."
    ),
    FELIPE: (
        "Kinesiólogo especializado en lesiones deportivas y dolor musculoesquelético. Combino terapia manual y "
        "ejercicio para que vuelvas a moverte sin dolor y con confianza."
    ),
    IGNACIO: (
        "Kinesiólogo enfocado en rehabilitación después de lesiones y cirugías. Cada plan de ejercicios se ajusta "
        "a tu ritmo y a tus objetivos."
    ),
    VALENTINA: (
        "Pediatra con foco en el desarrollo de niños y niñas desde el nacimiento hasta la adolescencia. "
        "Acompaño a cada familia en sus controles y resuelvo sus dudas sin apuro."
    ),
    SEBASTIAN: (
        "Nutricionista clínico. Diseño planes de alimentación realistas, sin dietas extremas, para bajar de peso, "
        "mejorar tu energía o manejar condiciones como diabetes e hipertensión."
    ),
    CATALINA: (
        "Dermatóloga con experiencia en acné, dermatitis y prevención del cáncer de piel. "
        "Reviso lunares con dermatoscopio y te explico qué cuidar."
    ),
    RODRIGO: (
        "Cirujano dentista con 10 años de experiencia en odontología general. "
        "Mi prioridad es que vengas tranquilo y salgas sin dolor."
    ),
    FERNANDA: (
        "Ortodoncista. Trabajo con brackets y alineadores para niños, jóvenes y adultos, "
        "con un plan claro desde la primera evaluación."
    ),
    DIEGO: (
        "Odontopediatra. Hago que la visita al dentista sea una buena experiencia para los más pequeños, "
        "con paciencia y explicaciones a su medida."
    ),
}

# Quienes tienen ilustración (frontend/public/images/people). El resto muestra sus iniciales.
WITH_IMAGE = {CAMILA, MATIAS, CAROLINA, FELIPE, IGNACIO}

# Disponibilidad de quienes atienden: (correo, centro, días, tramos). Siempre dentro del horario del centro.
AVAILABILITY = [
    # Camila es administradora y también atiende.
    (CAMILA, ALAMEDA, (MON, WED, FRI), [("09:00", "13:00")]),
    (MATIAS, ALAMEDA, WEEKDAYS, [("14:00", "19:00")]),
    (MATIAS, ALAMEDA, (SAT,), [("09:00", "13:00")]),
    # Felipe atiende el mismo lunes en ambos centros, en horarios que no se cruzan.
    (FELIPE, ALAMEDA, (MON, WED), [("09:00", "13:00")]),
    (FELIPE, NUNOA, (MON,), [("15:00", "20:00")]),
    (FELIPE, NUNOA, (TUE, THU), [("08:00", "13:00")]),
    (IGNACIO, NUNOA, WEEKDAYS, [("08:00", "13:00"), ("14:00", "18:00")]),
    (VALENTINA, PROVIDENCIA, WEEKDAYS, [("09:00", "13:00")]),
    (SEBASTIAN, PROVIDENCIA, (MON, WED, FRI), [("14:00", "19:00")]),
    (SEBASTIAN, PROVIDENCIA, (SAT,), [("09:00", "13:00")]),
    (CATALINA, PROVIDENCIA, (TUE, THU), [("09:00", "13:00"), ("14:00", "19:00")]),
    (RODRIGO, MAIPU, WEEKDAYS, [("10:00", "14:00")]),
    (FERNANDA, MAIPU, (MON, WED, FRI), [("15:00", "20:00")]),
    (DIEGO, MAIPU, (TUE, THU), [("15:00", "20:00")]),
    (DIEGO, MAIPU, (SAT,), [("10:00", "14:00")]),
]

# Agenda cerrada: horas que el profesional reserva para agendar él mismo. No aparecen en el perfil público.
# Matías guarda los jueves en la tarde para los pacientes que ya atiende.
RESERVED_HOURS = [
    (MATIAS, ALAMEDA, (THU,), [("14:00", "16:00")]),
]

# Citas de ejemplo para ver la agenda con datos: (correo, centro, servicio, [(paciente, teléfono, comentario)]).
# Se reparten a lo largo de los 30 días que se pueden agendar, en horas libres: así la agenda tiene datos
# durante todo el mes y las citas siempre respetan la disponibilidad y no se cruzan.
SAMPLE_APPOINTMENTS = [
    (CAMILA, ALAMEDA, "Consulta de medicina general", [
        ("Josefa Morales", "+56987654321", "Vengo por un control anual."),
        ("Raúl Gutiérrez", "+56987650101", ""),
        ("Elena Campos", "+56987650102", "Necesito renovar la receta de la presión."),
        ("Hugo Paredes", "+56987650103", ""),
    ]),
    (CAMILA, ALAMEDA, "Control de exámenes", [
        ("Marcela Ibarra", "+56987650104", "Traigo exámenes de sangre."),
        ("Andrés Poblete", "+56987650105", ""),
    ]),
    (MATIAS, ALAMEDA, "Sesión de psicología", [
        ("Benjamín Castro", "+56976543210", ""),
        ("Sofía Navarrete", "+56976540201", "Es mi primera sesión."),
        ("Tomás Aguilera", "+56976540202", ""),
        ("Ignacia Riquelme", "+56976540203", ""),
        ("Cristóbal Leiva", "+56976540204", "Prefiero que me llamen antes de la sesión."),
    ]),
    (FELIPE, ALAMEDA, "Sesión de kinesiología", [
        ("Antonia Reyes", "+56965432109", "Dolor lumbar hace dos semanas."),
        ("Pedro Salinas", "+56965430301", ""),
        ("Renata Bustos", "+56965430302", "Dolor de hombro al levantar el brazo."),
    ]),
    (FELIPE, NUNOA, "Evaluación kinésica", [
        ("Vicente Soto", "+56954321098", ""),
        ("Gabriel Orellana", "+56954320401", "Me torcí la rodilla corriendo."),
        ("Paula Zamora", "+56954320402", ""),
    ]),
    (IGNACIO, NUNOA, "Rehabilitación deportiva", [
        ("Martina Díaz", "+56943210987", "Esguince de tobillo jugando fútbol."),
        ("Lucas Henríquez", "+56943210501", "Operado de rodilla hace un mes."),
        ("Amanda Cárdenas", "+56943210502", ""),
    ]),
    (IGNACIO, NUNOA, "Sesión de kinesiología", [
        ("Fernando Toro", "+56943210503", ""),
        ("Trinidad Rojo", "+56943210504", "Tendinitis en la muñeca."),
    ]),
    (VALENTINA, PROVIDENCIA, "Control niño sano", [
        ("Florencia Vargas", "+56932109876", "Control de los 2 años."),
        ("Mateo Espinoza", "+56932100601", "Control de los 6 meses."),
        ("Julieta Fuenzalida", "+56932100602", ""),
    ]),
    (VALENTINA, PROVIDENCIA, "Consulta pediátrica", [
        ("Emilia Sepúlveda", "+56932100603", "Tiene fiebre desde ayer."),
    ]),
    (SEBASTIAN, PROVIDENCIA, "Consulta nutricional", [
        ("Joaquín Pizarro", "+56921098765", ""),
        ("Carla Méndez", "+56921090701", "Quiero mejorar mi alimentación."),
        ("Ricardo Alarcón", "+56921090702", "Tengo diabetes tipo 2."),
    ]),
    (CATALINA, PROVIDENCIA, "Revisión de lunares", [
        ("Andrea Saavedra", "+56921090801", "Un lunar cambió de color."),
        ("Martín Cortés", "+56921090802", ""),
    ]),
    (CATALINA, PROVIDENCIA, "Consulta dermatológica", [
        ("Paz Valenzuela", "+56921090803", "Acné que no mejora con tratamiento."),
    ]),
    (RODRIGO, MAIPU, "Limpieza dental", [
        ("Agustín Rivas", "+56910987654", ""),
        ("Javier Molina", "+56910980901", ""),
        ("Constanza Peña", "+56910980902", "Me sangran las encías."),
    ]),
    (FERNANDA, MAIPU, "Evaluación de ortodoncia", [
        ("Isidora Medina", "+56998765432", "Para mi hija de 12 años."),
        ("Bruno Gallardo", "+56998761001", ""),
    ]),
    (FERNANDA, MAIPU, "Control de brackets", [
        ("Maximiliano Tapia", "+56998761002", ""),
    ]),
    (DIEGO, MAIPU, "Atención dental infantil", [
        ("Agustina Bravo", "+56998761003", "Primera visita al dentista, tiene 4 años."),
        ("Simón Carrasco", "+56998761004", ""),
    ]),
]


# Términos y condiciones de ejemplo. Incluyen cómo se usan los datos del paciente (Ley 21.719).
_PRIVACY = (
    "Datos personales: tu nombre, correo, teléfono y comentario se usan solo para gestionar tu cita en este centro. "
    "No se comparten con terceros. Puedes pedir verlos, corregirlos o eliminarlos escribiendo al centro."
)
# Cada párrafo se separa con una línea en blanco.
SAMPLE_TERMS = {
    ALAMEDA: [
        "Cancelaciones: avisa con al menos 24 horas de anticipación. Las inasistencias sin aviso no tienen devolución.",
        "Atención de menores: los pacientes menores de 18 años deben venir con un adulto responsable.",
        _PRIVACY,
    ],
    NUNOA: [
        "Solo atendemos pacientes mayores de 15 años.",
        "Llega 10 minutos antes con ropa cómoda. Si llegas tarde, la sesión termina a la hora agendada.",
        "Las inasistencias sin aviso no tienen devolución.",
        _PRIVACY,
    ],
    PROVIDENCIA: [
        "Cancelaciones: avisa con al menos 12 horas de anticipación.",
        "Los pacientes menores de 18 años deben venir con un adulto responsable.",
        _PRIVACY,
    ],
    MAIPU: [
        "Cancelaciones: avisa con al menos 24 horas de anticipación. Las inasistencias sin aviso no tienen devolución.",
        "Si llegas más de 15 minutos tarde, la hora se puede reagendar.",
        _PRIVACY,
    ],
}


def next_date(month: int, day: int) -> date:
    """La próxima vez que llega ese día del año, contando hoy."""
    today = clock.today()
    this_year = date(today.year, month, day)
    return this_year if this_year >= today else date(today.year + 1, month, day)


def time_ranges(days, ranges):
    """Expande (días, tramos) en una fila por día y tramo: ((lun, mar), [9–13]) → lun 9–13 y mar 9–13."""
    for weekday in days:
        for starts_at, ends_at in ranges:
            yield {"weekday": weekday, "starts_at": time.fromisoformat(starts_at), "ends_at": time.fromisoformat(ends_at)}


def load_initial_data() -> None:
    centers = {}
    for name, data in CENTERS.items():
        center = Center(
            name=name, slug=slugify(name), description=data["description"], image_url=f"/images/centers/{slugify(name)}.webp"
        )
        centers[name] = center
        db.session.add(center)
        for days, ranges in data["hours"]:
            db.session.add_all(CenterHours(center=center, **row) for row in time_ranges(days, ranges))
        for month, day, reason in CLOSURES:
            db.session.add(CenterClosure(center=center, date=next_date(month, day), reason=reason))

    # Se calcula una sola vez: el hash es lento a propósito, para dificultar ataques de fuerza bruta.
    password_hash = generate_password_hash(PASSWORD)

    memberships = {}
    for name, email, roles in USERS:
        avatar_url = f"/images/people/{slugify(name)}.webp" if email in WITH_IMAGE else ""
        user = User(
            name=name,
            email=email,
            password_hash=password_hash,
            slug=user_slug(name),
            avatar_url=avatar_url,
            bio=BIOS.get(email, ""),
        )
        db.session.add(user)
        db.session.flush()  # Así el siguiente user_slug ve esta URL como ocupada.
        for center_name, (role, specialty) in roles.items():
            membership = Membership(user=user, center=centers[center_name], role=role, specialty=specialty)
            memberships[(email, center_name)] = membership
            db.session.add(membership)

    # Los servicios van después de las personas, porque cada uno indica quiénes lo ofrecen.
    for center_name, data in CENTERS.items():
        for category, service_name, price, minutes, emails in data["services"]:
            professionals = [memberships[(email, center_name)] for email in emails]
            db.session.add(
                Service(
                    center=centers[center_name],
                    category=category,
                    name=service_name,
                    price_clp=price,
                    duration_minutes=minutes,
                    professionals=professionals,
                )
            )

    for email, center_name, days, ranges in AVAILABILITY:
        membership = memberships[(email, center_name)]
        db.session.add_all(Availability(membership=membership, **row) for row in time_ranges(days, ranges))

    for email, center_name, days, ranges in RESERVED_HOURS:
        membership = memberships[(email, center_name)]
        db.session.add_all(ReservedHours(membership=membership, **row) for row in time_ranges(days, ranges))

    db.session.commit()


def load_sample_appointments() -> None:
    """Agenda las citas de ejemplo desde mañana. Los tests no las cargan, para partir siempre con la agenda vacía."""
    tomorrow = clock.today() + timedelta(days=1)
    for email, center_name, service_name, patients in SAMPLE_APPOINTMENTS:
        member = (
            Membership.query.join(User).join(Center).filter(User.email == email, Center.name == center_name).one()
        )
        service = Service.query.filter_by(center_id=member.center_id, name=service_name).one()
        free_days = [times for day, times in sorted(available_slots(member, service).items()) if day >= tomorrow]
        for number, (times, (patient, phone, comment)) in enumerate(zip(evenly_spaced(free_days, len(patients)), patients)):
            data = {
                "patient_name": patient,
                "patient_email": f"{slugify(patient)}@correo.cl",
                "patient_phone": phone,
                "patient_comment": comment,
            }
            # Una hora distinta cada vez (la primera, la tercera…), para que no queden todas a la misma hora.
            create_appointment(service, member, times[(number * 2) % len(times)], data)


def evenly_spaced(items: list, count: int) -> list:
    """`count` elementos repartidos a lo largo de la lista: de 12 días libres y 3 citas, el 1.º, el 5.º y el 9.º."""
    if count >= len(items):
        return items
    step = len(items) / count
    return [items[int(number * step)] for number in range(count)]


def load_sample_terms() -> None:
    """Carga los TyC de ejemplo. Los tests no los cargan: parten de centros sin TyC y los escriben cuando los necesitan."""
    for center_name, paragraphs in SAMPLE_TERMS.items():
        center = Center.query.filter_by(name=center_name).one()
        db.session.add(CenterTerms(center_id=center.id, version=1, content="\n\n".join(paragraphs)))
    db.session.commit()


def delete_all_data() -> None:
    # Se borra en orden inverso a las dependencias: primero lo que apunta a otras tablas.
    db.session.query(Appointment).delete()
    db.session.query(CenterTerms).delete()
    db.session.execute(service_professionals.delete())
    for model in (ReservedHours, Availability, CenterHours, CenterClosure, CenterSlug, Service, Membership, User, Center):
        db.session.query(model).delete()
    db.session.commit()


@click.command("seed")
@click.option("--reset", is_flag=True, help="Borra todos los datos y vuelve a cargar los iniciales.")
def seed_command(reset: bool) -> None:
    """Carga los datos iniciales. Por defecto, solo si la base está vacía."""
    if reset:
        delete_all_data()
    elif db.session.query(User).first() is not None:
        click.echo("La base ya tiene datos, no se cargó nada. Usa --reset para reiniciarla.")
        return

    load_initial_data()
    load_sample_terms()
    load_sample_appointments()
    click.echo(f"Datos iniciales cargados. Contraseña de todos los usuarios: {PASSWORD}")
