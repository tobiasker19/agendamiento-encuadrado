"""Guardar citas. Lo usan el perfil público y la plataforma, para que ambos respeten las mismas reglas."""

from datetime import datetime, timedelta

from sqlalchemy import func
from sqlalchemy.exc import IntegrityError

from app import db
from app.appointments.models import Appointment
from app.centers.models import CenterTerms, Membership
from app.errors import ApiError
from app.services.models import Service


def commit_or_slot_taken() -> None:
    """Guarda. Si PostgreSQL rechaza la cita por cruzarse con otra (alguien tomó la hora un instante antes), responde 409."""
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise ApiError(409, "slot_taken", "Esa hora se acaba de tomar. Elige otra.") from None


def create_appointment(
    service: Service, member: Membership, starts_at: datetime, patient: dict, terms: CenterTerms | None = None
) -> Appointment:
    """Crea la cita con una copia del nombre, precio y duración del servicio: si después cambia, la cita mantiene lo acordado.

    `terms` es la versión de los TyC que aceptó el paciente; se guarda junto con la hora de aceptación.
    """
    appointment = Appointment(
        center_id=member.center_id,
        professional_id=member.id,
        professional_user_id=member.user_id,
        service_id=service.id,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=service.duration_minutes),
        service_name=service.name,
        price_clp=service.price_clp,
        terms_id=terms.id if terms else None,
        terms_accepted_at=func.now() if terms else None,
        **patient,
    )
    db.session.add(appointment)
    commit_or_slot_taken()
    return appointment


def reschedule(appointment: Appointment, starts_at: datetime) -> None:
    """Mueve la cita manteniendo la duración acordada."""
    duration = appointment.duration
    appointment.starts_at = starts_at
    appointment.ends_at = starts_at + duration
    commit_or_slot_taken()
