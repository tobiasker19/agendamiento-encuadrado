"""Endpoints de la plataforma para un centro. Todos se protegen con @require_permission."""

from flask import Blueprint
from sqlalchemy import select

from app import db
from app.centers import rules
from app.centers.models import Membership, attending_members
from app.centers.permissions import Permission, require_permission
from app.centers.serializers import serialize_membership
from app.centers.terms import current_terms, serialize_terms, update_terms
from app.request_body import json_body
from app.schedules.models import Availability, CenterClosure, center_hours
from app.schedules.rules import as_json
from app.services.models import active_services
from app.services.serializers import serialize_service

centers = Blueprint("centers", __name__, url_prefix="/api/centers")


@centers.get("/<int:center_id>")
@require_permission(Permission.VIEW_CENTER)
def get_center(center_id: int, membership: Membership):
    return serialize_membership(membership)


@centers.patch("/<int:center_id>")
@require_permission(Permission.EDIT_CENTER)
def update_center(center_id: int, membership: Membership):
    """Edita nombre y descripción. Si cambia el nombre, cambia la URL pública y la anterior redirige."""
    data = json_body()
    center = membership.center
    if "name" in data:
        rules.rename(center, rules.clean_name(data["name"]))
    if "description" in data:
        center.description = rules.clean_description(data["description"])
    db.session.commit()
    return {"id": center.id, "name": center.name, "slug": center.slug, "description": center.description}


@centers.get("/<int:center_id>/settings")
@require_permission(Permission.EDIT_CENTER)
def get_settings(center_id: int, membership: Membership):
    """Todo lo que muestra la pantalla de configuración, en una sola petición."""
    center = membership.center
    closures = db.session.scalars(
        select(CenterClosure).where(CenterClosure.center_id == center_id).order_by(CenterClosure.date)
    )
    return {
        "center": {"id": center.id, "name": center.name, "slug": center.slug, "description": center.description},
        "hours": as_json(center_hours(center_id)),
        "closures": [{"date": c.date.isoformat(), "reason": c.reason} for c in closures],
        "team": [serialize_team_member(m) for m in attending_members(center_id)],
        "services": [serialize_service(s) for s in active_services(center_id)],
        "terms": serialize_terms(current_terms(center_id)),
    }


@centers.put("/<int:center_id>/terms")
@require_permission(Permission.EDIT_CENTER)
def put_terms(center_id: int, membership: Membership):
    """Cambia los TyC. Cada cambio es una versión nueva; las citas anteriores mantienen la que aceptaron."""
    data = json_body()
    return {"terms": serialize_terms(update_terms(center_id, data.get("content")))}


def serialize_team_member(member: Membership) -> dict:
    availability = db.session.scalars(select(Availability).where(Availability.membership_id == member.id))
    return {
        "membership_id": member.id,
        "name": member.user.name,
        "avatar_url": member.user.avatar_url,
        "role": member.role.value,
        "specialty": member.specialty,
        "availability": as_json(availability),
    }
