from flask import Blueprint, current_app
from sqlalchemy import text
from sqlalchemy.exc import OperationalError

from app import db

api = Blueprint("api", __name__, url_prefix="/api")


@api.get("/health")
def health():
    """Indica si el backend está arriba y si logra conectarse a la base de datos."""
    try:
        db.session.execute(text("SELECT 1"))
        return {"backend": "ok", "database": "ok"}
    except OperationalError as error:
        current_app.logger.error("No se pudo conectar a la base de datos: %s", error)
        return {"backend": "ok", "database": "error"}, 503
