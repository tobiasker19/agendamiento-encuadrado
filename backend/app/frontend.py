import mimetypes
from pathlib import Path

from flask import send_from_directory

from app.errors import not_found

# Build de React (`npm run build`). En el contenedor de producción queda en la misma ruta relativa.
DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"

# Python 3.12 no reconoce .webp: sin esto las ilustraciones se entregarían como binario genérico.
mimetypes.add_type("image/webp", ".webp")


def register_frontend(app) -> None:
    """En producción Flask sirve el build de React, así frontend y API comparten dominio y cookie de sesión.

    Los archivos que existen se entregan tal cual; cualquier otra ruta devuelve index.html para que
    React Router la resuelva. Sin build (en desarrollo lo sirve Vite) no se registra nada.
    """
    if not (DIST / "index.html").is_file():
        return

    @app.get("/", defaults={"path": ""})
    @app.get("/<path:path>")
    def frontend(path: str):
        if path.startswith("api/"):
            raise not_found("Esta ruta de la API no existe.")
        if path and (DIST / path).is_file():
            return send_from_directory(DIST, path)
        return send_from_directory(DIST, "index.html")
