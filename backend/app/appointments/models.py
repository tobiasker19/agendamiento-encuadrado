from datetime import datetime, timedelta
from enum import StrEnum

from sqlalchemy import (
    DDL,
    CheckConstraint,
    DateTime,
    Enum,
    ForeignKey,
    String,
    event,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import ExcludeConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app import db
from app.auth.models import User
from app.centers.models import Center, CenterTerms, Membership
from app.services.models import Service


class AppointmentStatus(StrEnum):
    CONFIRMED = "confirmed"
    # Cancelar no borra la cita (nada se borra): cambia su estado y libera la hora.
    CANCELLED = "cancelled"


class Appointment(db.Model):
    """Una cita: paciente + profesional + servicio + fecha y hora."""

    __tablename__ = "appointments"
    __table_args__ = (
        CheckConstraint("starts_at < ends_at", name="starts_before_ends"),
        # Dos citas confirmadas de la misma persona no pueden cruzarse, aunque sean en centros distintos.
        # Lo garantiza PostgreSQL: si dos pacientes piden la misma hora al mismo tiempo, solo una se guarda.
        ExcludeConstraint(
            ("professional_user_id", "="),
            (text("tsrange(starts_at, ends_at)"), "&&"),
            where=text("status = 'confirmed'"),
            using="gist",
            name="no_overlapping_appointments",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    center_id: Mapped[int] = mapped_column(ForeignKey("centers.id"))
    # Quién atiende, en este centro (su membresía).
    professional_id: Mapped[int] = mapped_column(ForeignKey("memberships.id"))
    # La misma persona, sin importar el centro: es lo que usa la regla de no cruzarse.
    professional_user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    service_id: Mapped[int] = mapped_column(ForeignKey("services.id"))
    starts_at: Mapped[datetime]
    ends_at: Mapped[datetime]
    # Copia de lo acordado al agendar: nombre y precio del servicio, y su duración (de starts_at a ends_at).
    # Si el Administrador cambia o archiva el servicio después, la cita mantiene lo que se le ofreció al paciente.
    service_name: Mapped[str] = mapped_column(String(120))
    price_clp: Mapped[int]

    patient_name: Mapped[str] = mapped_column(String(120))
    patient_email: Mapped[str] = mapped_column(String(254))
    patient_phone: Mapped[str] = mapped_column(String(20))  # Formato internacional: +56912345678
    # Opcional. Puede contener datos de salud: solo lo ven el profesional de la cita y el Administrador.
    patient_comment: Mapped[str] = mapped_column(String(300), server_default="")

    # Versión de los TyC que aceptó el paciente, y cuándo. Vacíos si el centro no tenía TyC o si se agendó
    # desde la plataforma (ahí el paciente no está frente a la pantalla para aceptarlos).
    terms_id: Mapped[int | None] = mapped_column(ForeignKey("center_terms.id"))
    terms_accepted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    status: Mapped[AppointmentStatus] = mapped_column(
        Enum(
            AppointmentStatus,
            name="appointment_status",
            native_enum=False,
            create_constraint=True,
            length=20,
            values_callable=lambda statuses: [s.value for s in statuses],
        ),
        server_default=AppointmentStatus.CONFIRMED.value,
    )
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    center: Mapped[Center] = relationship()
    professional: Mapped[Membership] = relationship()
    professional_user: Mapped[User] = relationship()
    service: Mapped[Service] = relationship()
    terms: Mapped[CenterTerms | None] = relationship()

    @property
    def duration(self) -> timedelta:
        """La duración acordada, que se mantiene al reagendar aunque el servicio cambie."""
        return self.ends_at - self.starts_at


# La regla de no cruzarse necesita la extensión btree_gist de PostgreSQL (compara un id con "=" dentro de un índice GiST).
event.listen(Appointment.__table__, "before_create", DDL("CREATE EXTENSION IF NOT EXISTS btree_gist"))
