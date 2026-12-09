"""Reglas de los servicios: qué datos son válidos y quiénes pueden ofrecerlos."""

from sqlalchemy import select

from app import db
from app.centers.models import ATTENDING_ROLES, Membership
from app.errors import validation_error
from app.schedules.models import center_ranges
from app.schedules.rules import longest_minutes

NAME_MAX = 120
CATEGORY_MAX = 80


def whole_number(value) -> int | None:
    """Acepta solo enteros (no decimales, textos ni true/false)."""
    return value if isinstance(value, int) and not isinstance(value, bool) else None


def clean_service(data: dict, center_id: int) -> dict:
    """Valida un servicio completo y devuelve sus datos listos para guardar. Junta todos los errores para mostrarlos de una vez."""
    errors = {}

    name = str(data.get("name") or "").strip()
    if not name:
        errors["name"] = "Escribe el nombre del servicio."
    elif len(name) > NAME_MAX:
        errors["name"] = f"Máximo {NAME_MAX} caracteres."

    category = str(data.get("category") or "").strip()
    if len(category) > CATEGORY_MAX:
        errors["category"] = f"Máximo {CATEGORY_MAX} caracteres."

    price = whole_number(data.get("price_clp"))
    if price is None or price < 0:
        errors["price_clp"] = "El precio debe ser un número entero de 0 o más."

    duration = whole_number(data.get("duration_minutes"))
    longest = longest_minutes(center_ranges(center_id))
    if duration is None or duration <= 0:
        errors["duration_minutes"] = "La duración debe ser un número entero de minutos mayor a 0."
    elif duration > longest:
        errors["duration_minutes"] = f"No puede durar más que el tramo más largo del horario del centro ({longest} min)."

    ids = data.get("professional_ids")
    professionals = []
    if not isinstance(ids, list) or not ids or any(whole_number(i) is None for i in ids):
        errors["professional_ids"] = "Elige al menos un profesional que ofrezca este servicio."
    else:
        professionals = find_professionals(set(ids), center_id)
        if len(professionals) != len(set(ids)):
            errors["professional_ids"] = "Alguno de los profesionales elegidos no atiende en este centro."

    if errors:
        raise validation_error("Revisa los campos.", errors)
    return {
        "name": name,
        "category": category,
        "price_clp": price,
        "duration_minutes": duration,
        "professionals": professionals,
    }


def find_professionals(ids: set[int], center_id: int) -> list[Membership]:
    """Quienes atienden en este centro, de entre los ids recibidos. Ids de otros centros o de recepcionistas no se encuentran."""
    return list(
        db.session.scalars(
            select(Membership).where(
                Membership.id.in_(ids),
                Membership.center_id == center_id,
                Membership.role.in_(ATTENDING_ROLES),
            )
        )
    )
