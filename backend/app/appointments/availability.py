"""Horas disponibles para agendar. Se calculan en el servidor: así no se envían al navegador las citas de otros pacientes."""

from datetime import date, datetime, timedelta

from sqlalchemy import select

from app import clock, db
from app.appointments.models import Appointment, AppointmentStatus
from app.centers.models import Membership
from app.schedules.models import (
    Availability,
    CenterClosure,
    ReservedHours,
    center_ranges,
)
from app.schedules.rules import TimeRange
from app.services.models import Service

BOOKING_DAYS = 30  # Se puede agendar desde hoy hasta 30 días más.


def working_windows(member: Membership) -> list[TimeRange]:
    """Cuándo atiende la persona en este centro: su disponibilidad recortada al horario del centro.

    Si el administrador achicó el horario del centro después, la disponibilidad se recorta sola.
    """
    center = center_ranges(member.center_id)
    own = db.session.scalars(select(Availability).where(Availability.membership_id == member.id))
    windows = []
    for a in own:
        for c in center:
            if a.weekday == c.weekday:
                starts_at, ends_at = max(a.starts_at, c.starts_at), min(a.ends_at, c.ends_at)
                if starts_at < ends_at:
                    windows.append(TimeRange(a.weekday, starts_at, ends_at))
    return sorted(windows)


def reserved_ranges(member: Membership) -> list[TimeRange]:
    """Las horas de "agenda cerrada" de la persona en este centro."""
    rows = db.session.scalars(select(ReservedHours).where(ReservedHours.membership_id == member.id))
    return sorted(TimeRange(r.weekday, r.starts_at, r.ends_at) for r in rows)


def without(windows: list[TimeRange], removed: list[TimeRange]) -> list[TimeRange]:
    """Quita de cada tramo las partes que se cruzan con `removed` (ej. 14–19 sin 14–16 queda 16–19)."""
    result = []
    for window in windows:
        pieces = [window]
        for cut in (r for r in removed if r.weekday == window.weekday):
            next_pieces = []
            for piece in pieces:
                if piece.starts_at < cut.starts_at:
                    next_pieces.append(TimeRange(piece.weekday, piece.starts_at, min(piece.ends_at, cut.starts_at)))
                if cut.ends_at < piece.ends_at:
                    next_pieces.append(TimeRange(piece.weekday, max(piece.starts_at, cut.ends_at), piece.ends_at))
            pieces = next_pieces
        result.extend(pieces)
    return sorted(result)


def busy_times(
    user_id: int, first_day: date, last_day: date, ignore_appointment_id: int | None = None
) -> list[tuple[datetime, datetime]]:
    """Citas confirmadas de la persona en cualquier centro: no puede estar en dos lugares a la vez."""
    query = select(Appointment.starts_at, Appointment.ends_at).where(
        Appointment.professional_user_id == user_id,
        Appointment.status == AppointmentStatus.CONFIRMED,
        Appointment.starts_at < datetime.combine(last_day + timedelta(days=1), datetime.min.time()),
        Appointment.ends_at > datetime.combine(first_day, datetime.min.time()),
    )
    if ignore_appointment_id is not None:
        query = query.where(Appointment.id != ignore_appointment_id)
    return sorted((row.starts_at, row.ends_at) for row in db.session.execute(query))


def available_slots(
    member: Membership,
    service: Service,
    now: datetime | None = None,
    *,
    include_reserved: bool = False,
    ignore_appointment_id: int | None = None,
    duration: timedelta | None = None,
) -> dict[date, list[datetime]]:
    """Horas de inicio libres por día, en bloques del largo del servicio. Los días sin horas no aparecen.

    - `include_reserved`: desde la plataforma también se ofrecen las horas de agenda cerrada; en el perfil público, no.
    - `ignore_appointment_id`: al reagendar, la cita que se mueve no ocupa su propia hora.
    - `duration`: al reagendar, la duración acordada en la cita, aunque el servicio haya cambiado después.
    """
    now = now or clock.now()
    first_day = now.date()
    last_day = first_day + timedelta(days=BOOKING_DAYS - 1)
    duration = duration or timedelta(minutes=service.duration_minutes)

    windows = working_windows(member)
    if not include_reserved:
        windows = without(windows, reserved_ranges(member))
    closed = set(
        db.session.scalars(
            select(CenterClosure.date).where(
                CenterClosure.center_id == member.center_id,
                CenterClosure.date.between(first_day, last_day),
            )
        )
    )
    busy = busy_times(member.user_id, first_day, last_day, ignore_appointment_id)

    slots: dict[date, list[datetime]] = {}
    for offset in range(BOOKING_DAYS):
        day = first_day + timedelta(days=offset)
        if day in closed:
            continue
        for window in (w for w in windows if w.weekday == day.weekday()):
            start = datetime.combine(day, window.starts_at)
            end_of_window = datetime.combine(day, window.ends_at)
            while start + duration <= end_of_window:
                clash = next((b for b in busy if b[0] < start + duration and start < b[1]), None)
                if clash:
                    start = clash[1]  # Sigue justo cuando termina la cita que ocupa ese momento.
                    continue
                if start > now:
                    slots.setdefault(day, []).append(start)
                start += duration
    return slots
