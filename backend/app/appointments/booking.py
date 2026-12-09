"""Guardar citas. Lo usan el perfil público y la plataforma, para que ambos respeten las mismas reglas."""

from datetime import datetime, timedelta

from sqlalchemy.exc import IntegrityError

from app import db
from app.appointments.models import Appointment
from app.centers.models import Membership
from app.errors import ApiError
from app.services.models import Service


def commit_or_slot_taken() -> None:
    """Guarda. Si PostgreSQL rechaza la cita por cruzarse con otra (alguien tomó la hora un instante antes), responde 409."""
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise ApiError(409, "slot_taken", "Esa hora se acaba de tomar. Elige otra.") from None


def create_appointment(service: Service, member: Membership, starts_at: datetime, patient: dict) -> Appointment:
    """Crea la cita con una copia del precio: si después cambia el servicio, la cita mantiene lo acordado."""
    appointment = Appointment(
        center_id=member.center_id,
        professional_id=member.id,
        professional_user_id=member.user_id,
        service_id=service.id,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=service.duration_minutes),
        price_clp=service.price_clp,
        **patient,
    )
    db.session.add(appointment)
    commit_or_slot_taken()
    return appointment


def reschedule(appointment: Appointment, starts_at: datetime) -> None:
    """Mueve la cita manteniendo su duración."""
    duration = appointment.ends_at - appointment.starts_at
    appointment.starts_at = starts_at
    appointment.ends_at = starts_at + duration
    commit_or_slot_taken()
