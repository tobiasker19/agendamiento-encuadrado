def error_response(status: int, code: str, message: str, fields: dict | None = None):
    """Formato único de error de la API: {"error": {"code", "message", "fields"?}}."""
    error = {"code": code, "message": message}
    if fields:
        error["fields"] = fields
    return {"error": error}, status
