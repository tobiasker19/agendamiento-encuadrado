from flask import session

from app import db
from app.auth.models import User


def current_user() -> User | None:
    """El usuario de la sesión, leído desde la base en cada petición (así siempre está al día)."""
    user_id = session.get("user_id")
    return db.session.get(User, user_id) if user_id else None
