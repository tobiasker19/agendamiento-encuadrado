from flask import Blueprint, current_app
from sqlalchemy import text
from sqlalchemy.exc import OperationalError

from app import db

health = Blueprint("health", __name__, url_prefix="/api")


@health.get("/health")
def check_health():
    """Indica si el backend está arriba y si logra conectarse a la base de datos."""
    try:
        db.session.execute(text("SELECT 1"))
        return {"backend": "ok", "database": "ok"}
    except OperationalError as error:
        current_app.logger.error("No se pudo conectar a la base de datos: %s", error)
        return {"backend": "ok", "database": "error"}, 503
