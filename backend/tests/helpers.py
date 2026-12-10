"""Funciones comunes de los tests: buscar en los datos iniciales por nombre o correo (sin depender de ids fijos), fechas y citas.

Los nombres de centros y los correos vienen del seed, que es lo que cargan los tests.
"""

from datetime import date, datetime, timedelta

from sqlalchemy import select

from app import db
from app.appointments.models import Appointment
from app.auth.models import User
from app.centers.models import Center, Membership
from app.seed import ALAMEDA, CAMILA, CAROLINA, FELIPE, IGNACIO, MATIAS, NUNOA  # noqa: F401  (se reexportan)
from app.services.models import Service


def center_id(name: str) -> int:
    return db.session.scalar(select(Center.id).where(Center.name == name))


def user_id(email: str) -> int:
    return db.session.scalar(select(User.id).where(User.email == email))


def member_id(email: str, center: str) -> int:
    """La membresía de una persona en un centro."""
    return db.session.scalar(
        select(Membership.id).join(User).join(Center).where(User.email == email, Center.name == center)
    )


def service_id(name: str, center: str) -> int:
    return db.session.scalar(select(Service.id).join(Center).where(Service.name == name, Center.name == center))


def next_weekday(weekday: int) -> date:
    """El próximo día de la semana indicado, siempre desde mañana (así ninguna hora de ese día ya pasó)."""
    days_ahead = (weekday - date.today().weekday() - 1) % 7 + 1
    return date.today() + timedelta(days=days_ahead)


def at(day: date, hour: str) -> str:
    return f"{day.isoformat()}T{hour}"


def add_appointment(email: str, center: str, service_name: str, starts_at: datetime) -> Appointment:
    """Guarda una cita directo en la base, sin pasar por las validaciones de la API."""
    member = db.session.get(Membership, member_id(email, center))
    service = db.session.get(Service, service_id(service_name, center))
    appointment = Appointment(
        center_id=member.center_id,
        professional_id=member.id,
        professional_user_id=member.user_id,
        service_id=service.id,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=service.duration_minutes),
        service_name=service.name,
        price_clp=service.price_clp,
        patient_name="Paciente",
        patient_email="p@correo.cl",
        patient_phone="+56912345678",
    )
    db.session.add(appointment)
    db.session.commit()
    return appointment
