"""Login, logout y usuario actual. La sesión es una cookie firmada que guarda solo el id del usuario."""

from flask import Blueprint, request, session
from sqlalchemy import select
from werkzeug.security import check_password_hash

from app import db
from app.auth.current_user import current_user
from app.auth.models import BIO_MAX, User
from app.centers.permissions import ROLE_PERMISSIONS, Permission
from app.centers.routes import serialize_membership
from app.errors import error_response, validation_error
from app.seed import DEMO_ACCOUNTS, PASSWORD

auth = Blueprint("auth", __name__, url_prefix="/api/auth")


def serialize_session(user: User) -> dict:
    """Lo que el frontend necesita saber: quién es el usuario y, en cada centro, su rol y permisos."""
    memberships = sorted(user.memberships, key=lambda m: m.center.name)
    return {
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "avatar_url": user.avatar_url,
            # Para enlazar a su perfil público y editar su "Sobre mí" desde el panel.
            "slug": user.slug,
            "bio": user.bio,
        },
        "memberships": [serialize_membership(m) for m in memberships],
    }


@auth.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    missing = {}
    if not email:
        missing["email"] = "Ingresa tu correo."
    if not password:
        missing["password"] = "Ingresa tu contraseña."
    if missing:
        return error_response(400, "validation_error", "Revisa los campos.", missing)

    user = db.session.query(User).filter_by(email=email).first()
    # Mismo mensaje si el correo no existe o si la contraseña es incorrecta:
    # se cuida no revelar qué correos están registrados.
    if user is None or not check_password_hash(user.password_hash, password):
        return error_response(401, "invalid_credentials", "Correo o contraseña incorrectos.")

    session.clear()
    session["user_id"] = user.id
    # "Recordarme": la cookie dura 30 días. Si no, se borra al cerrar el navegador.
    session.permanent = data.get("remember") is True
    return serialize_session(user)


@auth.get("/demo-accounts")
def demo_accounts():
    """Cuentas de ejemplo para el login: una por rol y una con varios centros, para evaluar cada caso con un clic.

    Existe porque esta aplicación es una demo con datos iniciales: todas usan la contraseña del seed.
    Si alguna cuenta ya no existe en la base, simplemente no se muestra.
    """
    users = {u.email: u for u in db.session.scalars(select(User).where(User.email.in_([e for e, _, _ in DEMO_ACCOUNTS])))}
    return {
        "password": PASSWORD,
        "accounts": [
            {
                "label": label,
                "description": description,
                "name": users[email].name,
                "email": email,
                "avatar_url": users[email].avatar_url,
            }
            for email, label, description in DEMO_ACCOUNTS
            if email in users
        ],
    }


@auth.post("/logout")
def logout():
    # Siempre responde bien, haya o no sesión: cerrar sesión nunca debería fallar.
    session.clear()
    return "", 204


@auth.get("/me")
def me():
    user = current_user()
    if user is None:
        return error_response(401, "unauthenticated", "Inicia sesión para continuar.")
    return serialize_session(user)


@auth.patch("/me")
def update_me():
    """Edita el perfil propio. Hoy, el "Sobre mí": es de la persona, así que sale igual en todos sus centros.

    Solo quien atiende en algún centro tiene perfil público; una Recepcionista (solo lectura) no puede editarlo.
    """
    user = current_user()
    if user is None:
        return error_response(401, "unauthenticated", "Inicia sesión para continuar.")
    if not any(Permission.VIEW_OWN_AGENDA in ROLE_PERMISSIONS[m.role] for m in user.memberships):
        return error_response(403, "forbidden", "Solo quien atiende pacientes tiene perfil público.")
    data = request.get_json(silent=True) or {}
    bio = str(data.get("bio") or "").strip()
    if len(bio) > BIO_MAX:
        raise validation_error("Revisa los campos.", {"bio": f"Máximo {BIO_MAX} caracteres."})
    user.bio = bio
    db.session.commit()
    return serialize_session(user)
