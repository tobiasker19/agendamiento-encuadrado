"""Login, logout y usuario actual. La sesión es una cookie firmada que guarda solo el id del usuario."""

from flask import Blueprint, request, session
from werkzeug.security import check_password_hash

from app import db
from app.errors import error_response
from app.models import User

auth = Blueprint("auth", __name__, url_prefix="/api/auth")


def current_user() -> User | None:
    """El usuario de la sesión, leído desde la base en cada petición (así siempre está al día)."""
    user_id = session.get("user_id")
    return db.session.get(User, user_id) if user_id else None


def serialize_session(user: User) -> dict:
    """Lo que el frontend necesita saber del usuario: quién es y en qué centros está, con qué rol."""
    memberships = sorted(user.memberships, key=lambda m: m.center.name)
    return {
        "user": {"id": user.id, "name": user.name, "email": user.email},
        "memberships": [
            {
                "center": {"id": m.center.id, "name": m.center.name, "slug": m.center.slug},
                "role": m.role.value,
            }
            for m in memberships
        ],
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
