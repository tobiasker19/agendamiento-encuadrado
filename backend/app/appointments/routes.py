"""Agenda en la plataforma. Qué citas ve cada uno depende de su rol en el centro."""

from datetime import date, datetime

from flask import Blueprint
from sqlalchemy import select

from app import db
from app.appointments.models import Appointment, AppointmentStatus
from app.centers.models import Membership, Role
from app.centers.permissions import ROLE_PERMISSIONS, Permission, require_permission

appointments = Blueprint("appointments", __name__, url_prefix="/api/centers")


@appointments.get("/<int:center_id>/appointments")
@require_permission(Permission.VIEW_CENTER)
def list_appointments(center_id: int, membership: Membership):
    """Próximas citas confirmadas. Administrador y Recepcionista ven las de todo el centro; el Profesional, solo las suyas."""
    permissions = ROLE_PERMISSIONS[membership.role]
    query = select(Appointment).where(
        Appointment.center_id == center_id,
        Appointment.status == AppointmentStatus.CONFIRMED,
        Appointment.starts_at >= datetime.combine(date.today(), datetime.min.time()),
    )
    if Permission.VIEW_CENTER_AGENDA not in permissions:
        query = query.where(Appointment.professional_id == membership.id)

    rows = db.session.scalars(query.order_by(Appointment.starts_at))
    return {"appointments": [serialize(a, membership) for a in rows]}


def serialize(appointment: Appointment, viewer: Membership) -> dict:
    data = {
        "id": appointment.id,
        "starts_at": appointment.starts_at.isoformat(timespec="minutes"),
        "ends_at": appointment.ends_at.isoformat(timespec="minutes"),
        "service": appointment.service.name,
        "professional": {"id": appointment.professional_id, "name": appointment.professional_user.name},
        # Nombre y teléfono: lo útil para identificar y contactar al paciente.
        "patient": {"name": appointment.patient_name, "phone": appointment.patient_phone},
    }
    # El comentario puede tener datos de salud: solo lo ven el profesional de la cita y el Administrador.
    if viewer.role == Role.ADMIN or viewer.id == appointment.professional_id:
        data["patient"]["comment"] = appointment.patient_comment
    return data
