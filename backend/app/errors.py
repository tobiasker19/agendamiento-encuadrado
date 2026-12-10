class ApiError(Exception):
    """Error que se lanza con `raise` desde cualquier función; Flask lo convierte en la respuesta JSON de error."""

    def __init__(self, status: int, code: str, message: str, fields: dict | None = None):
        super().__init__(message)
        self.status, self.code, self.message, self.fields = status, code, message, fields


def validation_error(message: str, fields: dict | None = None) -> ApiError:
    """Datos inválidos (400). `fields` indica qué campo falló, para mostrarlo junto a él en el formulario."""
    return ApiError(400, "validation_error", message, fields)


def unauthenticated() -> ApiError:
    return ApiError(401, "unauthenticated", "Inicia sesión para continuar.")


def forbidden(message: str = "No tienes permiso para esta acción.") -> ApiError:
    return ApiError(403, "forbidden", message)


def not_found(message: str = "No se encontró lo que buscas.") -> ApiError:
    return ApiError(404, "not_found", message)


def register_error_handlers(app) -> None:
    @app.errorhandler(ApiError)
    def handle_api_error(error: ApiError):
        """Formato único de error de la API: {"error": {"code", "message", "fields"?}}."""
        body = {"code": error.code, "message": error.message}
        if error.fields:
            body["fields"] = error.fields
        return {"error": body}, error.status
