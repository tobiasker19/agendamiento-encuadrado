def error_response(status: int, code: str, message: str, fields: dict | None = None):
    """Formato único de error de la API: {"error": {"code", "message", "fields"?}}."""
    error = {"code": code, "message": message}
    if fields:
        error["fields"] = fields
    return {"error": error}, status


class ApiError(Exception):
    """Error que se puede lanzar desde cualquier función; Flask lo convierte en la respuesta JSON de arriba."""

    def __init__(self, status: int, code: str, message: str, fields: dict | None = None):
        super().__init__(message)
        self.status, self.code, self.message, self.fields = status, code, message, fields


def validation_error(message: str, fields: dict | None = None) -> ApiError:
    """Datos inválidos (400). `fields` indica qué campo falló, para mostrarlo junto a él en el formulario."""
    return ApiError(400, "validation_error", message, fields)


def not_found(message: str = "No se encontró lo que buscas.") -> ApiError:
    return ApiError(404, "not_found", message)


def register_error_handlers(app) -> None:
    @app.errorhandler(ApiError)
    def handle_api_error(error: ApiError):
        return error_response(error.status, error.code, error.message, error.fields)
