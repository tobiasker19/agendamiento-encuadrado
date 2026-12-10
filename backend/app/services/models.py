from datetime import datetime

from sqlalchemy import CheckConstraint, Column, ForeignKey, String, Table, func, select
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app import db
from app.centers.models import Center, Membership

# Qué profesionales ofrecen cada servicio. Solo une dos tablas, por eso no tiene una clase propia.
service_professionals = Table(
    "service_professionals",
    db.metadata,
    Column("service_id", ForeignKey("services.id"), primary_key=True),
    Column("membership_id", ForeignKey("memberships.id"), primary_key=True),
)


class Service(db.Model):
    """Atención que ofrece el centro (ej. "Sesión de kinesiología"). La ofrecen uno o varios de sus profesionales."""

    __tablename__ = "services"
    __table_args__ = (
        # Hay evaluaciones gratuitas, así que $0 es válido. Siempre pesos enteros.
        CheckConstraint("price_clp >= 0", name="price_not_negative"),
        CheckConstraint("duration_minutes > 0", name="duration_positive"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    center_id: Mapped[int] = mapped_column(ForeignKey("centers.id"))
    name: Mapped[str] = mapped_column(String(120))
    # Agrupa los servicios en el perfil público (ej. "Nutrición": consulta, control, mediciones).
    category: Mapped[str] = mapped_column(String(80), server_default="")
    price_clp: Mapped[int]
    duration_minutes: Mapped[int]
    # Eliminar un servicio lo archiva: deja de ofrecerse, pero las citas que lo usan siguen válidas.
    archived_at: Mapped[datetime | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    center: Mapped[Center] = relationship()
    professionals: Mapped[list[Membership]] = relationship(secondary=service_professionals)


def active_services(center_id: int) -> list[Service]:
    """Los servicios que se ofrecen hoy (sin los archivados), agrupados por categoría y ordenados por nombre."""
    return list(
        db.session.scalars(
            select(Service)
            .where(Service.center_id == center_id, Service.archived_at.is_(None))
            .order_by(Service.category, Service.name)
        )
    )
