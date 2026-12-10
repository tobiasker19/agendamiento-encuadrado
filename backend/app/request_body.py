"""Lectura del cuerpo JSON de las peticiones, igual en todos los endpoints."""

from flask import request

from app.errors import validation_error


def json_body() -> dict:
    """El JSON de la petición como objeto. Sin cuerpo (o con JSON inválido) es un objeto vacío.

    Si llega otra cosa, como una lista, responde 400: así ningún endpoint falla con un error 500 al leer un campo.
    """
    data = request.get_json(silent=True)
    if data is None:
        return {}
    if not isinstance(data, dict):
        raise validation_error("Envía los datos como un objeto JSON.")
    return data
