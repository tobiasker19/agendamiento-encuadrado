"""Login, logout y usuario actual. La sesión es una cookie firmada que guarda solo el id del usuario."""

from flask import Blueprint, request, session
from werkzeug.security import check_password_hash

from app import db
from app.auth.current_user import current_user
from app.auth.models import User
from app.centers.routes import serialize_membership
from app.errors import error_response

auth = Blueprint("auth", __name__, url_prefix="/api/auth")


def serialize_session(user: User) -> dict:
    """Lo que el frontend necesita saber: quién es el usuario y, en cada centro, su rol y permisos."""
    memberships = sorted(user.memberships, key=lambda m: m.center.name)
    return {
        "user": {"id": user.id, "name": user.name, "email": user.email, "avatar_url": user.avatar_url},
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
    return serialize_session(user)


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
