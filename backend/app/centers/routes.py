"""Endpoints de la plataforma para un centro. Todos se protegen con @require_permission."""

from flask import Blueprint

from app.centers.models import Membership
from app.centers.permissions import Permission, permissions_for, require_permission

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
