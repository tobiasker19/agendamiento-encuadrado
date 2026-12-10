"""Reglas para agendar: qué se puede agendar y qué datos del paciente son válidos."""

import re
from datetime import datetime

import phonenumbers

from app import clock, db
from app.appointments.availability import available_slots
from app.appointments.models import Appointment
from app.centers.models import ATTENDING_ROLES, Center, Membership
from app.errors import ApiError, validation_error
from app.services.models import Service

NAME_MAX = 120
COMMENT_MAX = 300
# Revisión simple: algo@algo.algo. La validación real de un correo es que llegue un mensaje.
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def find_service_and_professional(center: Center, service_id, professional_id) -> tuple[Service, Membership]:
    """El servicio y el profesional elegidos, revisando que el profesional ofrezca ese servicio en este centro."""
    service = db.session.get(Service, service_id) if isinstance(service_id, int) else None
    if service is None or service.center_id != center.id or service.archived_at is not None:
        raise validation_error("Ese servicio no está disponible en este centro.")

    member = db.session.get(Membership, professional_id) if isinstance(professional_id, int) else None
    if member is None or member.center_id != center.id or member.role not in ATTENDING_ROLES:
        raise validation_error("Ese profesional no atiende en este centro.")
    if member not in service.professionals:
        raise validation_error(f"{member.user.name} no ofrece {service.name}.")
    return service, member


def clean_patient(data) -> dict:
    """Datos del paciente. Junta todos los errores para mostrarlos de una vez junto a cada campo."""
    data = data if isinstance(data, dict) else {}
    errors = {}

    name = str(data.get("name") or "").strip()
    if not name:
        errors["name"] = "Escribe tu nombre."
    elif len(name) > NAME_MAX:
        errors["name"] = f"Máximo {NAME_MAX} caracteres."

    email = str(data.get("email") or "").strip().lower()
    if not EMAIL_PATTERN.match(email):
        errors["email"] = "Escribe un correo válido, por ejemplo nombre@correo.cl."

    phone = normalize_phone(str(data.get("phone") or ""))
    if phone is None:
        errors["phone"] = "Escribe un teléfono válido, por ejemplo +56 9 1234 5678."

    comment = str(data.get("comment") or "").strip()
    if len(comment) > COMMENT_MAX:
        errors["comment"] = f"Máximo {COMMENT_MAX} caracteres."

    if errors:
        raise validation_error("Revisa tus datos.", errors)
    return {"patient_name": name, "patient_email": email, "patient_phone": phone, "patient_comment": comment}


def normalize_phone(value: str) -> str | None:
    """Teléfono en formato internacional (+56912345678). Sin código de país, se asume Chile.

    Se revisa que el largo calce con el país y no los rangos asignados, que cambian con el tiempo.
    """
    try:
        number = phonenumbers.parse(value, "CL")
    except phonenumbers.NumberParseException:
        return None
    if not phonenumbers.is_possible_number(number):
        return None
    return phonenumbers.format_number(number, phonenumbers.PhoneNumberFormat.E164)


def ensure_available(member: Membership, service: Service, value, **options) -> datetime:
    """La hora pedida debe ser una de las disponibles: dentro del horario, futura, sin cruces y en los próximos 30 días.

    `options` se pasan a `available_slots` (horas de agenda cerrada, cita que se reagenda y su duración acordada).
    """
    try:
        starts_at = datetime.fromisoformat(str(value))
    except ValueError:
        raise validation_error("Elige una hora válida.") from None
    if starts_at not in available_slots(member, service, **options).get(starts_at.date(), []):
        # Código propio: el frontend lo usa para volver a elegir hora sin perder los datos del paciente.
        raise ApiError(400, "slot_unavailable", "Esa hora no está disponible. Elige otra.")
    return starts_at


def is_upcoming(appointment: Appointment) -> bool:
    """Si la cita todavía no empieza. Una cita que ya empezó o pasó no se reagenda ni se cancela."""
    return appointment.starts_at > clock.now()


def ensure_upcoming(appointment: Appointment) -> None:
    if not is_upcoming(appointment):
        raise ApiError(400, "appointment_started", "Esta cita ya empezó o pasó: no se puede reagendar ni cancelar.")
