"""Perfil público del centro: lo que ve un paciente sin iniciar sesión.

Solo se entregan datos pensados para el público: sin correos, roles ni nada interno del centro.
"""

from datetime import timedelta

from flask import Blueprint, request
from sqlalchemy import select

from app import db
from app.appointments.availability import available_slots
from app.appointments.booking import create_appointment
from app.appointments.rules import (
    clean_patient,
    ensure_available,
    find_service_and_professional,
)
from app.auth.models import User
from app.centers.models import ATTENDING_ROLES, Center, CenterSlug, attending_members
from app.centers.terms import current_terms, ensure_accepted, serialize_terms
from app.errors import not_found
from app.request_body import json_body
from app.schedules.models import center_hours
from app.schedules.rules import as_json
from app.services.models import active_services
from app.services.serializers import serialize_service

public = Blueprint("public", __name__, url_prefix="/api/public")


def find_center_by_slug(slug: str) -> Center:
    """Busca por la URL actual o por una antigua (si el centro cambió de nombre)."""
    center = db.session.scalar(select(Center).where(Center.slug == slug))
    if center is None:
        center = db.session.scalar(select(Center).join(CenterSlug).where(CenterSlug.slug == slug))
    if center is None:
        raise not_found("No encontramos este centro. Revisa la dirección.")
    return center


def serialize_center(center: Center) -> dict:
    return {
        "name": center.name,
        "slug": center.slug,
        "description": center.description,
        "image_url": center.image_url,
    }


@public.get("/centers")
def list_public_centers():
    """Todos los centros, para la portada: el paciente elige dónde agendar sin conocer la URL de antemano."""
    centers = db.session.scalars(select(Center).order_by(Center.name))
    return {
        "centers": [
            {
                **serialize_center(center),
                "professionals": [
                    {
                        "name": m.user.name,
                        "slug": m.user.slug,
                        "avatar_url": m.user.avatar_url,
                        "specialty": m.specialty,
                    }
                    for m in attending_members(center.id)
                ],
            }
            for center in centers
        ]
    }


@public.get("/centers/<slug>")
def get_public_center(slug: str):
    """Datos del perfil. Si se llegó por una URL antigua, `slug` trae la actual para que el navegador la corrija."""
    center = find_center_by_slug(slug)
    services = active_services(center.id)
    return {
        "center": serialize_center(center),
        "hours": as_json(center_hours(center.id)),
        "professionals": [
            {
                "id": member.id,
                "name": member.user.name,
                "slug": member.user.slug,
                "avatar_url": member.user.avatar_url,
                "specialty": member.specialty,
                "service_ids": [s.id for s in services if member in s.professionals],
            }
            for member in attending_members(center.id)
        ],
        "services": [serialize_service(s) for s in services],
        # Los TyC vigentes, para leerlos antes de agendar. None si el centro no tiene.
        "terms": serialize_terms(current_terms(center.id)),
    }


@public.get("/professionals/<slug>")
def get_public_professional(slug: str):
    """Perfil de un profesional: quién es y qué servicios ofrece en cada centro donde atiende.

    Solo para quienes atienden: una recepcionista no tiene perfil público.
    """
    user = db.session.scalar(select(User).where(User.slug == slug))
    memberships = [m for m in user.memberships if m.role in ATTENDING_ROLES] if user else []
    if not memberships:
        raise not_found("No encontramos a este profesional. Revisa la dirección.")

    return {
        "professional": {"name": user.name, "slug": user.slug, "avatar_url": user.avatar_url, "bio": user.bio},
        "centers": [
            {
                "name": m.center.name,
                "slug": m.center.slug,
                "image_url": m.center.image_url,
                # Su id en ese centro: con él se agenda directo con este profesional.
                "professional_id": m.id,
                "specialty": m.specialty,
                "services": [serialize_service(s) for s in active_services(m.center_id) if m in s.professionals],
            }
            for m in sorted(memberships, key=lambda m: m.center.name)
        ],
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
    """Agenda una cita. Si otra persona tomó esa hora un instante antes, responde 409 para que elija otra.

    Si el centro tiene TyC, el paciente debe aceptar la versión vigente (`terms_id`).
    """
    center = find_center_by_slug(slug)
    data = json_body()
    service, member = find_service_and_professional(center, data.get("service_id"), data.get("professional_id"))
    patient = clean_patient(data.get("patient"))
    terms = ensure_accepted(center.id, data.get("terms_id"))
    starts_at = ensure_available(member, service, data.get("starts_at"))

    appointment = create_appointment(service, member, starts_at, patient, terms)

    return {
        "id": appointment.id,
        "center": center.name,
        "service": appointment.service_name,
        "professional": member.user.name,
        "starts_at": appointment.starts_at.isoformat(timespec="minutes"),
        "duration_minutes": appointment.duration // timedelta(minutes=1),
        "price_clp": appointment.price_clp,
    }, 201
