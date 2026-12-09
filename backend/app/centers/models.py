from datetime import datetime
from enum import StrEnum

from sqlalchemy import (
    DateTime,
    Enum,
    ForeignKey,
    String,
    Text,
    UniqueConstraint,
    func,
    select,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app import db
from app.auth.models import User


class Role(StrEnum):
    ADMIN = "admin"
    PROFESSIONAL = "professional"
    RECEPTIONIST = "receptionist"


# Quienes atienden pacientes: el Administrador también es profesional del centro. La Recepcionista no atiende.
ATTENDING_ROLES = (Role.ADMIN, Role.PROFESSIONAL)


class Center(db.Model):
    """Centro médico o equipo de profesionales."""

    __tablename__ = "centers"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    slug: Mapped[str] = mapped_column(String(140), unique=True)
    # Se muestra en el perfil público. Vacía hasta que el administrador la escriba.
    description: Mapped[str] = mapped_column(String(400), server_default="")
    # Ruta de la ilustración del centro (ej. "/images/centers/centro-integral-alameda.webp"). Vacía: iniciales.
    image_url: Mapped[str] = mapped_column(String(300), server_default="")
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    memberships: Mapped[list["Membership"]] = relationship(back_populates="center")


class CenterSlug(db.Model):
    """URL antigua de un centro. Si el centro cambia de nombre, su URL anterior redirige a la nueva."""

    __tablename__ = "center_slugs"

    id: Mapped[int] = mapped_column(primary_key=True)
    center_id: Mapped[int] = mapped_column(ForeignKey("centers.id"))
    # Única: una URL antigua apunta siempre a un solo centro.
    slug: Mapped[str] = mapped_column(String(140), unique=True)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    center: Mapped[Center] = relationship()


class CenterTerms(db.Model):
    """Una versión de los términos y condiciones (TyC) del centro.

    Nunca se edita: cada cambio crea una versión nueva. Así cada cita apunta al texto exacto que aceptó el paciente.
    La versión vigente es la última; si su texto está vacío, el centro no tiene TyC.
    """

    __tablename__ = "center_terms"
    __table_args__ = (UniqueConstraint("center_id", "version", name="uq_center_terms_version"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    center_id: Mapped[int] = mapped_column(ForeignKey("centers.id"))
    version: Mapped[int]
    content: Mapped[str] = mapped_column(Text)
    # Con zona horaria: es un registro de cuándo cambiaron, no una hora de agenda.
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Membership(db.Model):
    """Una persona en un centro, con el rol que tiene ahí."""

    __tablename__ = "memberships"
    # Una persona tiene un solo rol por centro.
    __table_args__ = (UniqueConstraint("user_id", "center_id", name="uq_memberships_user_center"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    center_id: Mapped[int] = mapped_column(ForeignKey("centers.id"))
    # Se guarda como texto validado (no como enum de PostgreSQL) para poder agregar roles fácilmente.
    role: Mapped[Role] = mapped_column(
        Enum(
            Role,
            name="role",
            native_enum=False,
            create_constraint=True,
            length=20,
            values_callable=lambda roles: [role.value for role in roles],
        )
    )
    # Se muestra en el perfil público (ej. "Psicología"). Va por centro: el enfoque puede ser distinto en cada uno.
    specialty: Mapped[str] = mapped_column(String(80), server_default="")
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    user: Mapped[User] = relationship(back_populates="memberships")
    center: Mapped[Center] = relationship(back_populates="memberships")


def attending_members(center_id: int) -> list[Membership]:
    """Quienes atienden en el centro (Administradores y Profesionales), ordenados por nombre."""
    members = db.session.scalars(
        select(Membership).where(Membership.center_id == center_id, Membership.role.in_(ATTENDING_ROLES))
    )
    return sorted(members, key=lambda m: m.user.name)
