"""Endpoints de la plataforma para un centro. Todos se protegen con @require_permission."""

from flask import Blueprint, request
from sqlalchemy import select

from app import db
from app.centers import rules
from app.centers.models import ATTENDING_ROLES, Membership
from app.centers.permissions import Permission, permissions_for, require_permission
from app.schedules.models import Availability, CenterClosure, CenterHours
from app.schedules.rules import as_json
from app.services.routes import active_services, serialize_service

centers = Blueprint("centers", __name__, url_prefix="/api/centers")


def serialize_membership(membership: Membership) -> dict:
    """Un centro junto con el rol y los permisos que el usuario tiene en él."""
    center = membership.center
    return {
        "center": {"id": center.id, "name": center.name, "slug": center.slug},
        "role": membership.role.value,
        "permissions": permissions_for(membership.role),
    }


@centers.get("/<int:center_id>")
@require_permission(Permission.VIEW_CENTER)
def get_center(center_id: int, membership: Membership):
    return serialize_membership(membership)


@centers.patch("/<int:center_id>")
@require_permission(Permission.EDIT_CENTER)
def update_center(center_id: int, membership: Membership):
    """Edita nombre y descripción. Si cambia el nombre, cambia la URL pública y la anterior redirige."""
    data = request.get_json(silent=True) or {}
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
    hours = db.session.scalars(select(CenterHours).where(CenterHours.center_id == center_id))
    closures = db.session.scalars(
        select(CenterClosure).where(CenterClosure.center_id == center_id).order_by(CenterClosure.date)
    )
    team = db.session.scalars(
        select(Membership).where(Membership.center_id == center_id, Membership.role.in_(ATTENDING_ROLES))
    )
    return {
        "center": {"id": center.id, "name": center.name, "slug": center.slug, "description": center.description},
        "hours": as_json(hours),
        "closures": [{"date": c.date.isoformat(), "reason": c.reason} for c in closures],
        "team": sorted((serialize_team_member(m) for m in team), key=lambda m: m["name"]),
        "services": [serialize_service(s) for s in active_services(center_id)],
    }


def serialize_team_member(member: Membership) -> dict:
    availability = db.session.scalars(select(Availability).where(Availability.membership_id == member.id))
    return {
        "membership_id": member.id,
        "name": member.user.name,
        "role": member.role.value,
        "specialty": member.specialty,
        "availability": as_json(availability),
    }
