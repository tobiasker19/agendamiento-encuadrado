"""Perfil público del centro: lo que ve un paciente sin iniciar sesión.

Solo se entregan datos pensados para el público: sin correos, roles ni nada interno del centro.
"""

from datetime import timedelta

from flask import Blueprint, request
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app import db
from app.appointments.availability import available_slots
from app.appointments.models import Appointment
from app.appointments.rules import clean_patient, ensure_available, find_service_and_professional
from app.centers.models import Center, CenterSlug, attending_members
from app.errors import ApiError, not_found
from app.schedules.models import center_hours
from app.schedules.rules import as_json
from app.services.routes import active_services, serialize_service

public = Blueprint("public", __name__, url_prefix="/api/public")


def find_center_by_slug(slug: str) -> Center:
    """Busca por la URL actual o por una antigua (si el centro cambió de nombre)."""
    center = db.session.scalar(select(Center).where(Center.slug == slug))
    if center is None:
        center = db.session.scalar(select(Center).join(CenterSlug).where(CenterSlug.slug == slug))
    if center is None:
        raise not_found("No encontramos este centro. Revisa la dirección.")
    return center


@public.get("/centers/<slug>")
def get_public_center(slug: str):
    """Datos del perfil. Si se llegó por una URL antigua, `slug` trae la actual para que el navegador la corrija."""
    center = find_center_by_slug(slug)
    services = active_services(center.id)
    return {
        "center": {"name": center.name, "slug": center.slug, "description": center.description},
        "hours": as_json(center_hours(center.id)),
        "professionals": [
            {
                "id": member.id,
                "name": member.user.name,
                "specialty": member.specialty,
                "service_ids": [s.id for s in services if member in s.professionals],
            }
            for member in attending_members(center.id)
        ],
        "services": [serialize_service(s) for s in services],
    }


@public.get("/centers/<slug>/availability")
def get_availability(slug: str):
    """Horas libres de un profesional para un servicio, por día: {"days": [{"date", "times": ["09:00", …]}]}."""
    center = find_center_by_slug(slug)
    service, member = find_service_and_professional(
        center, request.args.get("service_id", type=int), request.args.get("professional_id", type=int)
    )
    slots = available_slots(member, service)
    return {
        "days": [
            {"date": day.isoformat(), "times": [f"{t:%H:%M}" for t in times]} for day, times in sorted(slots.items())
        ]
    }


@public.post("/centers/<slug>/appointments")
def book_appointment(slug: str):
    """Agenda una cita. Si otra persona tomó esa hora un instante antes, responde 409 para que elija otra."""
    center = find_center_by_slug(slug)
    data = request.get_json(silent=True) or {}
    service, member = find_service_and_professional(center, data.get("service_id"), data.get("professional_id"))
    patient = clean_patient(data.get("patient"))
    starts_at = ensure_available(member, service, data.get("starts_at"))

    appointment = Appointment(
        center_id=center.id,
        professional_id=member.id,
        professional_user_id=member.user_id,
        service_id=service.id,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=service.duration_minutes),
        price_clp=service.price_clp,
        **patient,
    )
    db.session.add(appointment)
    try:
        db.session.commit()
    except IntegrityError:
        # La regla de PostgreSQL rechazó la cita: alguien tomó esa hora entre que se revisó y se guardó.
        db.session.rollback()
        raise ApiError(409, "slot_taken", "Esa hora se acaba de tomar. Elige otra.") from None

    return {
        "id": appointment.id,
        "center": center.name,
        "service": service.name,
        "professional": member.user.name,
        "starts_at": appointment.starts_at.isoformat(timespec="minutes"),
        "duration_minutes": service.duration_minutes,
        "price_clp": appointment.price_clp,
    }, 201
