from datetime import datetime

from sqlalchemy import CheckConstraint, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app import db


class Service(db.Model):
    """Atención que ofrece el centro (ej. "Sesión de kinesiología"). La ofrecen todos sus profesionales."""

    __tablename__ = "services"
    __table_args__ = (
        # Hay evaluaciones gratuitas, así que $0 es válido. Siempre pesos enteros.
        CheckConstraint("price_clp >= 0", name="price_not_negative"),
        CheckConstraint("duration_minutes > 0", name="duration_positive"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    center_id: Mapped[int] = mapped_column(ForeignKey("centers.id"))
    name: Mapped[str] = mapped_column(String(120))
    price_clp: Mapped[int]
    duration_minutes: Mapped[int]
    # Eliminar un servicio lo archiva: deja de ofrecerse, pero las citas que lo usan siguen válidas.
    archived_at: Mapped[datetime | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
