from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import String, func, select
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app import db
from app.slug import unique_slug

if TYPE_CHECKING:
    from app.centers.models import Membership


# Largo máximo del "Sobre mí" del perfil público.
BIO_MAX = 600


class User(db.Model):
    """Persona que ingresa a la plataforma. Su rol no está aquí, sino en cada membresía."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(254), unique=True)
    # URL de su perfil público: "Camila Rojas" → /p/camila-rojas.
    slug: Mapped[str] = mapped_column(String(140), unique=True)
    # Se muestra en su perfil público ("Sobre mí").
    bio: Mapped[str] = mapped_column(String(BIO_MAX), server_default="")
    password_hash: Mapped[str] = mapped_column(String(255))
    # Ruta de su ilustración (ej. "/images/people/camila-rojas.webp"). Vacía: se muestran sus iniciales.
    avatar_url: Mapped[str] = mapped_column(String(300), server_default="")
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    memberships: Mapped[list["Membership"]] = relationship(back_populates="user")

    @validates("email")
    def normalize_email(self, _key: str, email: str) -> str:
        # " Camila.Rojas@Mail.cl " y "camila.rojas@mail.cl" son el mismo usuario.
        return email.strip().lower()


def user_slug(name: str) -> str:
    """URL del perfil a partir del nombre. Si dos personas se llaman igual, la segunda termina en -2."""
    return unique_slug(name, lambda slug: db.session.scalar(select(User.id).where(User.slug == slug)) is not None)
