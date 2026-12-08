from datetime import datetime
from enum import StrEnum

from sqlalchemy import Enum, ForeignKey, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app import db


class Role(StrEnum):
    ADMIN = "admin"
    PROFESSIONAL = "professional"
    RECEPTIONIST = "receptionist"


class User(db.Model):
    """Persona que ingresa a la plataforma. Su rol no está aquí, sino en cada membresía."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    memberships: Mapped[list["Membership"]] = relationship(back_populates="user")

    @validates("email")
    def normalize_email(self, _key: str, email: str) -> str:
        # " Camila.Rojas@Mail.cl " y "camila.rojas@mail.cl" son el mismo usuario.
        return email.strip().lower()


class Center(db.Model):
    """Centro médico o equipo de profesionales."""

    __tablename__ = "centers"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    slug: Mapped[str] = mapped_column(String(140), unique=True)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    memberships: Mapped[list["Membership"]] = relationship(back_populates="center")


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
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    user: Mapped[User] = relationship(back_populates="memberships")
    center: Mapped[Center] = relationship(back_populates="memberships")
