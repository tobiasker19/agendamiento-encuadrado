"""Términos y condiciones (TyC) del centro: sus versiones y la aceptación del paciente al agendar."""

from sqlalchemy import func, select

from app import db
from app.centers.models import CenterTerms
from app.errors import ApiError, validation_error

TERMS_MAX = 5000


def current_terms(center_id: int) -> CenterTerms | None:
    """La versión vigente, o None si el centro no tiene TyC (nunca los escribió o los dejó vacíos)."""
    terms = db.session.scalar(
        select(CenterTerms).where(CenterTerms.center_id == center_id).order_by(CenterTerms.version.desc()).limit(1)
    )
    return terms if terms is not None and terms.content else None


def serialize_terms(terms: CenterTerms | None) -> dict | None:
    if terms is None:
        return None
    return {
        "id": terms.id,
        "version": terms.version,
        "content": terms.content,
        # Con zona horaria (ej. "2026-12-09T01:49:00+00:00"): el navegador la muestra en hora local.
        "updated_at": terms.created_at.isoformat(timespec="seconds"),
    }


def clean_content(value) -> str:
    content = str(value or "").strip()
    if len(content) > TERMS_MAX:
        raise validation_error("Revisa los campos.", {"content": f"Máximo {TERMS_MAX} caracteres."})
    return content


def update_terms(center_id: int, value) -> CenterTerms | None:
    """Guarda una versión nueva solo si el texto cambió: guardar sin cambios no obliga a aceptar otra versión."""
    content = clean_content(value)
    current = current_terms(center_id)
    if content == (current.content if current else ""):
        return current

    last_version = db.session.scalar(
        select(func.max(CenterTerms.version)).where(CenterTerms.center_id == center_id)
    )
    db.session.add(CenterTerms(center_id=center_id, version=(last_version or 0) + 1, content=content))
    db.session.commit()
    return current_terms(center_id)


def ensure_accepted(center_id: int, terms_id) -> CenterTerms | None:
    """Revisa que el paciente aceptó los TyC vigentes. Devuelve esa versión, o None si el centro no tiene TyC.

    El frontend envía el id de la versión que mostró. Si el centro los cambió mientras el paciente agendaba,
    responde 409 para que lea la versión nueva: no se puede dar por aceptado un texto que no vio.
    """
    current = current_terms(center_id)
    if current is None:
        return None
    if not isinstance(terms_id, int) or isinstance(terms_id, bool):
        raise validation_error("Revisa los campos.", {"terms": "Acepta los términos y condiciones para agendar."})
    if terms_id != current.id:
        raise ApiError(
            409, "terms_changed", "El centro actualizó sus términos y condiciones. Léelos y acéptalos de nuevo."
        )
    return current
