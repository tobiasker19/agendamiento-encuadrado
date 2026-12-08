"""Perfil público del centro: lo que ve un paciente sin iniciar sesión.

Solo se entregan datos pensados para el público: sin correos, roles ni nada interno del centro.
"""

from flask import Blueprint
from sqlalchemy import select

from app import db
from app.centers.models import Center, CenterSlug, attending_members
from app.errors import not_found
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
