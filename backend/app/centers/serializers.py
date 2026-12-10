"""Cómo se entrega una membresía en la API: el centro, el rol y los permisos que la persona tiene en él."""

from app.centers.models import Membership
from app.centers.permissions import permissions_for


def serialize_membership(membership: Membership) -> dict:
    """Un centro junto con el rol y los permisos que el usuario tiene en él."""
    center = membership.center
    return {
        # Id de la membresía: con él la persona gestiona su propia agenda en este centro.
        "id": membership.id,
        "center": {"id": center.id, "name": center.name, "slug": center.slug, "image_url": center.image_url},
        "role": membership.role.value,
        # La define el Administrador del centro; la persona la ve en "Mi perfil".
        "specialty": membership.specialty,
        "permissions": permissions_for(membership.role),
    }
