from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app import db

if TYPE_CHECKING:
    from app.centers.models import Membership


class User(db.Model):
    """Persona que ingresa a la plataforma. Su rol no está aquí, sino en cada membresía."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    # Ruta de su ilustración (ej. "/images/people/camila-rojas.webp"). Vacía: se muestran sus iniciales.
    avatar_url: Mapped[str] = mapped_column(String(300), server_default="")
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    memberships: Mapped[list["Membership"]] = relationship(back_populates="user")

    @validates("email")
    def normalize_email(self, _key: str, email: str) -> str:
        # " Camila.Rojas@Mail.cl " y "camila.rojas@mail.cl" son el mismo usuario.
        return email.strip().lower()
