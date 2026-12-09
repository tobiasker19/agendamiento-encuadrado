"""Horarios: cuándo abre el centro, qué días cierra y cuándo atiende cada profesional.

Los días de la semana van de 0 (lunes) a 6 (domingo), igual que `date.weekday()` de Python.
Un día con pausa para almorzar son dos tramos; un día sin tramos está cerrado.
"""

from datetime import date, time

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    SmallInteger,
    String,
    UniqueConstraint,
    select,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app import db
from app.centers.models import Center, Membership
from app.schedules.rules import TimeRange


def weekday_and_range_checks() -> tuple[CheckConstraint, CheckConstraint]:
    """Reglas que la base de datos revisa en cada tramo, para que nunca se guarde uno imposible."""
    return (
        CheckConstraint("weekday BETWEEN 0 AND 6", name="valid_weekday"),
        CheckConstraint("starts_at < ends_at", name="starts_before_ends"),
    )


class CenterHours(db.Model):
    """Un tramo del horario del centro en un día de la semana (ej. lunes de 09:00 a 13:00)."""

    __tablename__ = "center_hours"
    __table_args__ = weekday_and_range_checks()

    id: Mapped[int] = mapped_column(primary_key=True)
    center_id: Mapped[int] = mapped_column(ForeignKey("centers.id"))
    weekday: Mapped[int] = mapped_column(SmallInteger)
    starts_at: Mapped[time]
    ends_at: Mapped[time]

    center: Mapped[Center] = relationship()


class CenterClosure(db.Model):
    """Fecha puntual en que el centro no atiende, como un feriado."""

    __tablename__ = "center_closures"
    # Un mismo día no se marca dos veces como cerrado.
    __table_args__ = (UniqueConstraint("center_id", "date", name="uq_center_closures_center_date"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    center_id: Mapped[int] = mapped_column(ForeignKey("centers.id"))
    date: Mapped[date]
    reason: Mapped[str] = mapped_column(String(120), server_default="")

    center: Mapped[Center] = relationship()


class Availability(db.Model):
    """Un tramo en que un profesional atiende en un centro. Lo asigna el administrador, dentro del horario del centro."""

    __tablename__ = "availability"
    __table_args__ = weekday_and_range_checks()

    id: Mapped[int] = mapped_column(primary_key=True)
    # Va ligada a la membresía (persona + centro): la disponibilidad es distinta en cada centro.
    membership_id: Mapped[int] = mapped_column(ForeignKey("memberships.id"))
    weekday: Mapped[int] = mapped_column(SmallInteger)
    starts_at: Mapped[time]
    ends_at: Mapped[time]

    membership: Mapped[Membership] = relationship()


class ReservedHours(db.Model):
    """Un tramo de "agenda cerrada": el profesional lo reserva para agendar él mismo, desde la plataforma.

    Siempre dentro de su disponibilidad. Estas horas no se muestran en el perfil público.
    """

    __tablename__ = "reserved_hours"
    __table_args__ = weekday_and_range_checks()

    id: Mapped[int] = mapped_column(primary_key=True)
    membership_id: Mapped[int] = mapped_column(ForeignKey("memberships.id"))
    weekday: Mapped[int] = mapped_column(SmallInteger)
    starts_at: Mapped[time]
    ends_at: Mapped[time]

    membership: Mapped[Membership] = relationship()


def center_hours(center_id: int) -> list[CenterHours]:
    """Los tramos del horario del centro, ordenados por día y hora."""
    return list(
        db.session.scalars(
            select(CenterHours)
            .where(CenterHours.center_id == center_id)
            .order_by(CenterHours.weekday, CenterHours.starts_at)
        )
    )


def center_ranges(center_id: int) -> list[TimeRange]:
    """El horario del centro como tramos, para compararlo con disponibilidades y duraciones de servicios."""
    return [TimeRange(row.weekday, row.starts_at, row.ends_at) for row in center_hours(center_id)]
