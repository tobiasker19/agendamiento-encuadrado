import pytest
from flask import session

from app.centers.models import ATTENDING_ROLES, Role
from app.centers.permissions import ROLE_PERMISSIONS, Permission, require_permission
from app.errors import ApiError
from tests.helpers import ALAMEDA, NUNOA, center_id, user_id

# ---------- La matriz de permisos ----------


def test_admin_has_every_permission():
    assert ROLE_PERMISSIONS[Role.ADMIN] == set(Permission)


def test_professional_only_manages_own_agenda():
    assert ROLE_PERMISSIONS[Role.PROFESSIONAL] == {
        Permission.VIEW_CENTER,
        Permission.VIEW_OWN_AGENDA,
        Permission.MANAGE_OWN_APPOINTMENTS,
    }


def test_receptionist_is_read_only():
    assert ROLE_PERMISSIONS[Role.RECEPTIONIST] == {Permission.VIEW_CENTER, Permission.VIEW_CENTER_AGENDA}
    assert not any(p.value.startswith(("manage", "edit")) for p in ROLE_PERMISSIONS[Role.RECEPTIONIST])


def test_roles_with_own_agenda_are_the_ones_that_attend():
    # Tener agenda propia y atender (aparecer en el perfil público) son lo mismo: las dos reglas no pueden separarse.
    assert {role for role, permissions in ROLE_PERMISSIONS.items() if Permission.VIEW_OWN_AGENDA in permissions} == set(
        ATTENDING_ROLES
    )


# ---------- El decorador, probado con un endpoint de ejemplo que exige EDIT_CENTER ----------


@require_permission(Permission.EDIT_CENTER)
def edit_center_example(center_id, membership):
    return "ok"


def call_as(app, email, center):
    """Llama al endpoint de ejemplo; si el decorador lanza un error, devuelve (mensaje, status) como lo haría Flask."""
    with app.test_request_context():
        if email:
            session["user_id"] = user_id(email)
        try:
            return edit_center_example(center_id=center_id(center))
        except ApiError as error:
            return error.message, error.status


@pytest.mark.parametrize(
    ("email", "expected_status"),
    [
        ("camila.rojas@centroalameda.cl", 200),  # Administrador
        ("matias.fernandez@centroalameda.cl", 403),  # Profesional
        ("carolina.perez@centroalameda.cl", 403),  # Recepcionista
    ],
)
def test_only_admin_can_edit_center(app, email, expected_status):
    result = call_as(app, email, ALAMEDA)

    status = 200 if result == "ok" else result[1]
    assert status == expected_status


def test_without_session_is_unauthenticated(app):
    body, status = call_as(app, None, ALAMEDA)

    assert status == 401


def test_admin_of_one_center_cannot_edit_another(app):
    # Camila es administradora de Alameda, pero no pertenece a Ñuñoa.
    body, status = call_as(app, "camila.rojas@centroalameda.cl", NUNOA)

    assert status == 403


def test_role_depends_on_the_center(app):
    # Felipe es administrador en Ñuñoa y profesional en Alameda.
    assert call_as(app, "felipe.araya@kinenunoa.cl", NUNOA) == "ok"
    assert call_as(app, "felipe.araya@kinenunoa.cl", ALAMEDA)[1] == 403


# ---------- El endpoint GET /api/centers/<id> ----------


def test_member_gets_center_with_role_and_permissions(client, login):
    login("carolina.perez@centroalameda.cl")

    response = client.get(f"/api/centers/{center_id(ALAMEDA)}")

    assert response.status_code == 200
    assert response.json["center"]["name"] == ALAMEDA
    assert response.json["role"] == "receptionist"
    assert set(response.json["permissions"]) == {"view_center", "view_center_agenda"}


def test_non_member_gets_forbidden_without_center_data(client, login):
    login("camila.rojas@centroalameda.cl")

    response = client.get(f"/api/centers/{center_id(NUNOA)}")

    assert response.status_code == 403
    assert NUNOA not in response.get_data(as_text=True)


def test_nonexistent_center_looks_the_same_as_a_foreign_one(client, login):
    # Así no se puede adivinar qué ids de centro existen.
    login("camila.rojas@centroalameda.cl")

    assert client.get("/api/centers/999999").status_code == 403


def test_me_includes_permissions_per_center(client, login):
    login("felipe.araya@kinenunoa.cl")

    memberships = client.get("/api/auth/me").json["memberships"]
    permissions = {m["center"]["name"]: set(m["permissions"]) for m in memberships}

    assert "edit_center" in permissions[NUNOA]
    assert "edit_center" not in permissions[ALAMEDA]
