"""Qué puede hacer cada rol, y el decorador que lo verifica en cada endpoint de un centro.

La matriz se define una sola vez, aquí. El frontend la recibe desde /api/auth/me y no la repite.
"""

from enum import StrEnum
from functools import wraps

from app import db
from app.auth.current_user import current_user
from app.centers.models import Membership, Role
from app.errors import ApiError, error_response


class Permission(StrEnum):
    VIEW_CENTER = "view_center"
    # Tener agenda propia, es decir, atender pacientes. Por eso también define quién tiene perfil público.
    VIEW_OWN_AGENDA = "view_own_agenda"
    VIEW_CENTER_AGENDA = "view_center_agenda"
    # Ver el comentario de los pacientes de otros profesionales (puede tener datos de salud).
    # El de sus propios pacientes lo ve siempre quien atiende la cita.
    VIEW_PATIENT_COMMENTS = "view_patient_comments"
    MANAGE_OWN_APPOINTMENTS = "manage_own_appointments"
    MANAGE_ALL_APPOINTMENTS = "manage_all_appointments"
    EDIT_CENTER = "edit_center"
    MANAGE_SERVICES = "manage_services"


ROLE_PERMISSIONS: dict[Role, frozenset[Permission]] = {
    Role.ADMIN: frozenset(Permission),  # Todos los permisos.
    Role.PROFESSIONAL: frozenset(
        {Permission.VIEW_CENTER, Permission.VIEW_OWN_AGENDA, Permission.MANAGE_OWN_APPOINTMENTS}
    ),
    # Solo lectura: ve la agenda del centro, pero no modifica nada.
    Role.RECEPTIONIST: frozenset({Permission.VIEW_CENTER, Permission.VIEW_CENTER_AGENDA}),
}


def permissions_for(role: Role) -> list[str]:
    return sorted(ROLE_PERMISSIONS[role])


def can_manage(membership: Membership, professional_id: int) -> bool:
    """Si puede gestionar la agenda de ese profesional: la suya (Profesional) o la de cualquiera del centro (Administrador)."""
    permissions = ROLE_PERMISSIONS[membership.role]
    if Permission.MANAGE_ALL_APPOINTMENTS in permissions:
        return True
    return Permission.MANAGE_OWN_APPOINTMENTS in permissions and professional_id == membership.id


def can_see_comment(membership: Membership, professional_id: int) -> bool:
    """Si puede leer el comentario del paciente: el de sus propias citas o, con el permiso, el de cualquiera del centro."""
    return professional_id == membership.id or Permission.VIEW_PATIENT_COMMENTS in ROLE_PERMISSIONS[membership.role]


def ensure_can_manage(membership: Membership, professional_id: int) -> None:
    if not can_manage(membership, professional_id):
        raise ApiError(403, "forbidden", "Solo puedes gestionar tu propia agenda.")


def require_permission(permission: Permission):
    """Protege un endpoint de centro (su ruta debe tener `<int:center_id>`).

    1. Sin sesión → 401.
    2. No pertenece a ese centro → 403 (no se revela si el centro existe).
    3. Su rol en ese centro no tiene el permiso → 403.
    Si pasa, el endpoint recibe la membresía ya cargada en el argumento `membership`.
    """

    def decorator(view):
        @wraps(view)
        def wrapper(*args, center_id: int, **kwargs):
            user = current_user()
            if user is None:
                return error_response(401, "unauthenticated", "Inicia sesión para continuar.")

            membership = db.session.query(Membership).filter_by(user_id=user.id, center_id=center_id).first()
            if membership is None or permission not in ROLE_PERMISSIONS[membership.role]:
                return error_response(403, "forbidden", "No tienes permiso para esta acción.")

            return view(*args, center_id=center_id, membership=membership, **kwargs)

        return wrapper

    return decorator
