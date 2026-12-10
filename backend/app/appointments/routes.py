"""Agenda en la plataforma: ver, agendar, reagendar y cancelar citas según el rol en el centro."""

from datetime import datetime

from flask import Blueprint, request
from sqlalchemy import select

from app import clock, db
from app.appointments.availability import available_slots, reserved_ranges
from app.appointments.booking import create_appointment, reschedule
from app.appointments.models import Appointment, AppointmentStatus
from app.appointments.rules import (
    clean_patient,
    ensure_available,
    ensure_upcoming,
    find_service_and_professional,
    is_upcoming,
)
from app.centers.models import Membership
from app.centers.permissions import (
    ROLE_PERMISSIONS,
    Permission,
    can_manage,
    can_see_comment,
    ensure_can_manage,
    require_permission,
)
from app.errors import ApiError, not_found, validation_error
from app.request_body import json_body

appointments = Blueprint("appointments", __name__, url_prefix="/api/centers")


@appointments.get("/<int:center_id>/appointments")
@require_permission(Permission.VIEW_CENTER)
def list_appointments(center_id: int, membership: Membership):
    """Próximas citas confirmadas: las de todo el centro (Administrador y Recepcionista) o solo las propias (Profesional)."""
    permissions = ROLE_PERMISSIONS[membership.role]
    query = select(Appointment).where(
        Appointment.center_id == center_id,
        Appointment.status == AppointmentStatus.CONFIRMED,
        Appointment.starts_at >= datetime.combine(clock.today(), datetime.min.time()),
    )
    if Permission.VIEW_CENTER_AGENDA not in permissions:
        if Permission.VIEW_OWN_AGENDA not in permissions:
            raise ApiError(403, "forbidden", "No tienes permiso para ver la agenda.")
        query = query.where(Appointment.professional_id == membership.id)

    rows = db.session.scalars(query.order_by(Appointment.starts_at))
    return {"appointments": [serialize(a, membership) for a in rows]}


@appointments.get("/<int:center_id>/availability")
@require_permission(Permission.MANAGE_OWN_APPOINTMENTS)
def platform_availability(center_id: int, membership: Membership):
    """Horas libres para agendar o reagendar desde la plataforma. Incluye las de agenda cerrada y las marca.

    Con `appointment_id` (para reagendar) manda lo acordado en esa cita: su profesional y su duración, aunque el
    servicio haya cambiado o se haya archivado. Su hora cuenta como libre, así se puede mover a una hora que se cruce
    con la actual, pero su misma hora de inicio no se ofrece: elegirla no sería reagendar.
    """
    appointment_id = request.args.get("appointment_id", type=int)
    if appointment_id:
        appointment = find_appointment(center_id, appointment_id)
        service, member, duration = appointment.service, appointment.professional, appointment.duration
    else:
        appointment, duration = None, None
        service, member = find_service_and_professional(
            membership.center, request.args.get("service_id", type=int), request.args.get("professional_id", type=int)
        )
    ensure_can_manage(membership, member.id)
    slots = available_slots(
        member, service, include_reserved=True, ignore_appointment_id=appointment_id, duration=duration
    )
    current_start = appointment.starts_at if appointment else None
    reserved = reserved_ranges(member)

    def is_reserved(start: datetime) -> bool:
        return any(r.weekday == start.weekday() and r.starts_at <= start.time() < r.ends_at for r in reserved)

    return {
        "days": [
            {
                "date": day.isoformat(),
                "times": [f"{t:%H:%M}" for t in times if t != current_start],
                "reserved": [f"{t:%H:%M}" for t in times if t != current_start and is_reserved(t)],
            }
            for day, times in sorted(slots.items())
        ]
    }


@appointments.post("/<int:center_id>/appointments")
@require_permission(Permission.MANAGE_OWN_APPOINTMENTS)
def create_from_platform(center_id: int, membership: Membership):
    """El profesional agenda a su paciente (también en sus horas de agenda cerrada). El Administrador, a cualquiera."""
    data = json_body()
    service, member = find_service_and_professional(membership.center, data.get("service_id"), data.get("professional_id"))
    ensure_can_manage(membership, member.id)
    patient = clean_patient(data.get("patient"))
    starts_at = ensure_available(member, service, data.get("starts_at"), include_reserved=True)

    appointment = create_appointment(service, member, starts_at, patient)
    return serialize(appointment, membership), 201


@appointments.patch("/<int:center_id>/appointments/<int:appointment_id>")
@require_permission(Permission.MANAGE_OWN_APPOINTMENTS)
def reschedule_appointment(center_id: int, appointment_id: int, membership: Membership):
    """Cambia la hora de una cita, con el mismo profesional, servicio y duración acordada."""
    appointment = find_appointment(center_id, appointment_id)
    ensure_can_manage(membership, appointment.professional_id)
    ensure_upcoming(appointment)
    starts_at = ensure_available(
        appointment.professional,
        appointment.service,
        json_body().get("starts_at"),
        include_reserved=True,
        ignore_appointment_id=appointment.id,
        duration=appointment.duration,
    )
    if starts_at == appointment.starts_at:
        raise validation_error("La cita ya está a esa hora. Elige otra.", {"starts_at": "Elige una hora distinta."})

    reschedule(appointment, starts_at)
    return serialize(appointment, membership)


@appointments.post("/<int:center_id>/appointments/<int:appointment_id>/cancel")
@require_permission(Permission.MANAGE_OWN_APPOINTMENTS)
def cancel_appointment(center_id: int, appointment_id: int, membership: Membership):
    """Cancela la cita. No se borra: queda registrada como cancelada y su hora vuelve a estar libre."""
    appointment = find_appointment(center_id, appointment_id)
    ensure_can_manage(membership, appointment.professional_id)
    ensure_upcoming(appointment)
    appointment.status = AppointmentStatus.CANCELLED
    db.session.commit()
    return "", 204


def find_appointment(center_id: int, appointment_id: int) -> Appointment:
    """Una cita confirmada de este centro. Si es de otro centro, responde como si no existiera."""
    appointment = db.session.get(Appointment, appointment_id)
    if appointment is None or appointment.center_id != center_id or appointment.status != AppointmentStatus.CONFIRMED:
        raise not_found("No se encontró esa cita.")
    return appointment


def serialize(appointment: Appointment, viewer: Membership) -> dict:
    data = {
        "id": appointment.id,
        "starts_at": appointment.starts_at.isoformat(timespec="minutes"),
        "ends_at": appointment.ends_at.isoformat(timespec="minutes"),
        # El nombre acordado al agendar, no el actual del servicio.
        "service": appointment.service_name,
        "service_id": appointment.service_id,
        "professional": {
            "id": appointment.professional_id,
            "name": appointment.professional_user.name,
            "avatar_url": appointment.professional_user.avatar_url,
        },
        # Nombre y teléfono: lo útil para identificar y contactar al paciente.
        "patient": {"name": appointment.patient_name, "phone": appointment.patient_phone},
        # Para mostrar "Reagendar" y "Cancelar" solo a quien puede hacerlo, y solo si la cita aún no empieza.
        "can_manage": can_manage(viewer, appointment.professional_id) and is_upcoming(appointment),
        # Versión de los TyC que aceptó el paciente (None si no había o se agendó desde la plataforma).
        "terms_version": appointment.terms.version if appointment.terms else None,
    }
    # El comentario puede tener datos de salud: solo lo ven el profesional de la cita y quien tenga el permiso.
    if can_see_comment(viewer, appointment.professional_id):
        data["patient"]["comment"] = appointment.patient_comment
    return data
