"""Horario del centro, días cerrados y disponibilidad de cada profesional.

Los edita el Administrador, salvo las horas de agenda cerrada: esas las marca cada profesional.
"""

from datetime import date

from flask import Blueprint, request
from sqlalchemy import delete, select

from app import db
from app.appointments.availability import working_windows
from app.centers.models import ATTENDING_ROLES, Membership
from app.centers.permissions import Permission, ensure_can_manage, require_permission
from app.errors import ApiError, not_found, validation_error
from app.schedules import rules
from app.schedules.models import Availability, CenterClosure, CenterHours, ReservedHours, center_ranges
from app.services.models import Service

schedules = Blueprint("schedules", __name__, url_prefix="/api/centers")

REASON_MAX = 120
SPECIALTY_MAX = 80


@schedules.put("/<int:center_id>/hours")
@require_permission(Permission.EDIT_CENTER)
def update_hours(center_id: int, membership: Membership):
    """Reemplaza el horario completo de la semana. Un día sin tramos queda cerrado."""
    ranges = rules.parse_ranges((request.get_json(silent=True) or {}).get("hours"))

    # Ningún servicio puede quedar más largo que el tramo más largo: nunca se podría agendar.
    longest = rules.longest_minutes(ranges)
    services = db.session.scalars(select(Service).where(Service.center_id == center_id, Service.archived_at.is_(None)))
    too_long = [s for s in services if s.duration_minutes > longest]
    if too_long:
        names = ", ".join(f'"{s.name}" ({s.duration_minutes} min)' for s in too_long)
        raise validation_error(f"Con este horario no cabrían estos servicios: {names}. Ajusta el horario o su duración.")

    db.session.execute(delete(CenterHours).where(CenterHours.center_id == center_id))
    db.session.add_all(CenterHours(center_id=center_id, **r._asdict()) for r in ranges)
    db.session.commit()
    return {"hours": rules.as_json(ranges)}


@schedules.put("/<int:center_id>/closures")
@require_permission(Permission.EDIT_CENTER)
def update_closures(center_id: int, membership: Membership):
    """Reemplaza la lista de días cerrados (ej. feriados)."""
    items = (request.get_json(silent=True) or {}).get("closures")
    if not isinstance(items, list):
        raise validation_error("Envía una lista de días cerrados.")

    closures = {}
    for item in items:
        try:
            day = date.fromisoformat(str(item.get("date")))
        except (AttributeError, ValueError):
            raise validation_error("Cada día cerrado necesita una fecha válida (AAAA-MM-DD).") from None
        reason = str(item.get("reason") or "").strip()
        if len(reason) > REASON_MAX:
            raise validation_error(f"El motivo puede tener máximo {REASON_MAX} caracteres.")
        closures[day] = reason  # Si una fecha viene repetida, queda una sola vez.

    db.session.execute(delete(CenterClosure).where(CenterClosure.center_id == center_id))
    db.session.add_all(CenterClosure(center_id=center_id, date=d, reason=r) for d, r in closures.items())
    db.session.commit()
    return {"closures": [{"date": d.isoformat(), "reason": r} for d, r in sorted(closures.items())]}


@schedules.put("/<int:center_id>/team/<int:member_id>")
@require_permission(Permission.EDIT_CENTER)
def update_team_member(center_id: int, member_id: int, membership: Membership):
    """Especialidad y disponibilidad de quien atiende. La disponibilidad reemplaza a la anterior."""
    member = find_attending_member(center_id, member_id)

    data = request.get_json(silent=True) or {}
    if "specialty" in data:
        specialty = str(data["specialty"] or "").strip()
        if len(specialty) > SPECIALTY_MAX:
            raise validation_error("Revisa los campos.", {"specialty": f"Máximo {SPECIALTY_MAX} caracteres."})
        member.specialty = specialty

    if "availability" in data:
        ranges = rules.parse_ranges(data["availability"])
        rules.ensure_inside(ranges, center_ranges(center_id), "queda fuera del horario del centro.")
        ensure_free_in_other_centers(member, ranges)
        db.session.execute(delete(Availability).where(Availability.membership_id == member.id))
        db.session.add_all(Availability(membership_id=member.id, **r._asdict()) for r in ranges)

    db.session.commit()
    availability = db.session.scalars(select(Availability).where(Availability.membership_id == member.id))
    return {"membership_id": member.id, "specialty": member.specialty, "availability": rules.as_json(availability)}


@schedules.get("/<int:center_id>/team/<int:member_id>/reserved")
@require_permission(Permission.MANAGE_OWN_APPOINTMENTS)
def get_reserved_hours(center_id: int, member_id: int, membership: Membership):
    """Disponibilidad y horas de agenda cerrada del profesional, para marcarlas desde la plataforma."""
    member = find_attending_member(center_id, member_id)
    ensure_can_manage(membership, member.id)
    return reserved_response(member)


@schedules.put("/<int:center_id>/team/<int:member_id>/reserved")
@require_permission(Permission.MANAGE_OWN_APPOINTMENTS)
def update_reserved_hours(center_id: int, member_id: int, membership: Membership):
    """Reemplaza las horas de agenda cerrada. Deben estar dentro de la disponibilidad que asignó el Administrador."""
    member = find_attending_member(center_id, member_id)
    ensure_can_manage(membership, member.id)
    ranges = rules.parse_ranges((request.get_json(silent=True) or {}).get("reserved"))
    rules.ensure_inside(ranges, working_windows(member), "queda fuera de la disponibilidad.")

    db.session.execute(delete(ReservedHours).where(ReservedHours.membership_id == member.id))
    db.session.add_all(ReservedHours(membership_id=member.id, **r._asdict()) for r in ranges)
    db.session.commit()
    return reserved_response(member)


def reserved_response(member: Membership) -> dict:
    reserved = db.session.scalars(select(ReservedHours).where(ReservedHours.membership_id == member.id))
    return {
        "availability": rules.as_json(working_windows(member)),
        "reserved": rules.as_json(reserved),
    }


def find_attending_member(center_id: int, member_id: int) -> Membership:
    member = db.session.get(Membership, member_id)
    if member is None or member.center_id != center_id or member.role not in ATTENDING_ROLES:
        raise not_found("Esa persona no atiende en este centro.")
    return member


def ensure_free_in_other_centers(member: Membership, ranges: list[rules.TimeRange]) -> None:
    """Una persona no puede estar disponible en dos centros a la vez.

    Solo se responde que el horario está ocupado, sin decir en qué centro: así se evita el cruce
    sin mostrar información de otros centros.
    """
    others = db.session.scalars(
        select(Availability)
        .join(Membership, Availability.membership_id == Membership.id)
        .where(Membership.user_id == member.user_id, Membership.id != member.id)
    )
    busy = [rules.TimeRange(a.weekday, a.starts_at, a.ends_at) for a in others]
    for time_range in ranges:
        if any(rules.overlaps(time_range, other) for other in busy):
            raise ApiError(409, "schedule_conflict", f"El {time_range.label()} está ocupado en otro centro.")
