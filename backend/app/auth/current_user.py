from flask import session

from app import db
from app.auth.models import User
from app.errors import unauthenticated


def current_user() -> User | None:
    """El usuario de la sesión, leído desde la base en cada petición (así siempre está al día)."""
    user_id = session.get("user_id")
    return db.session.get(User, user_id) if user_id else None


def require_user() -> User:
    """El usuario de la sesión. Sin sesión, responde 401."""
    user = current_user()
    if user is None:
        raise unauthenticated()
    return user
