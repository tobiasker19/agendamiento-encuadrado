"""Funciones para buscar en los datos iniciales por nombre o correo, sin depender de ids fijos.

Los nombres de centros y los correos vienen del seed, que es lo que cargan los tests.
"""

from sqlalchemy import select

from app import db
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
