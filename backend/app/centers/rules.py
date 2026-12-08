"""Reglas del centro: nombre, descripción y su URL pública."""

import re

from sqlalchemy import select

from app import db
from app.centers.models import Center, CenterSlug
from app.errors import validation_error
from app.slug import slugify

NAME_MAX = 120
DESCRIPTION_MAX = 400


def clean_name(value) -> str:
    name = str(value or "").strip()
    if not name:
        raise validation_error("Revisa los campos.", {"name": "Escribe el nombre del centro."})
    if len(name) > NAME_MAX:
        raise validation_error("Revisa los campos.", {"name": f"Máximo {NAME_MAX} caracteres."})
    if not slugify(name):
        raise validation_error("Revisa los campos.", {"name": "El nombre debe tener al menos una letra o número."})
    return name


def clean_description(value) -> str:
    description = str(value or "").strip()
    if len(description) > DESCRIPTION_MAX:
        raise validation_error("Revisa los campos.", {"description": f"Máximo {DESCRIPTION_MAX} caracteres."})
    return description


def slug_taken(slug: str) -> bool:
    """Una URL está ocupada si la usa un centro o si es la URL antigua de alguno (sigue redirigiendo)."""
    in_use = db.session.scalar(select(Center.id).where(Center.slug == slug))
    old = db.session.scalar(select(CenterSlug.id).where(CenterSlug.slug == slug))
    return in_use is not None or old is not None


def unique_slug(name: str) -> str:
    """URL a partir del nombre. Si ya existe, agrega -2, -3… para diferenciar centros con el mismo nombre."""
    base = slugify(name)
    slug, number = base, 2
    while slug_taken(slug):
        slug, number = f"{base}-{number}", number + 1
    return slug


def rename(center: Center, name: str) -> None:
    """Cambia el nombre y la URL. La URL anterior se guarda para que los enlaces viejos sigan funcionando."""
    center.name = name
    # Si solo cambió una mayúscula o una tilde, la URL actual sigue sirviendo (incluye las terminadas en -2, -3…).
    if re.fullmatch(rf"{re.escape(slugify(name))}(-\d+)?", center.slug):
        return

    # Si vuelve a un nombre que ya tuvo, recupera esa URL en vez de crear otra.
    previous = db.session.scalar(
        select(CenterSlug).where(CenterSlug.center_id == center.id, CenterSlug.slug == slugify(name))
    )
    if previous is not None:
        db.session.delete(previous)
        db.session.flush()

    db.session.add(CenterSlug(center=center, slug=center.slug))
    db.session.flush()
    center.slug = slugify(name) if previous is not None else unique_slug(name)
