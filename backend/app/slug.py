import re
import unicodedata
from collections.abc import Callable


def slugify(text: str) -> str:
    """Convierte un nombre en una URL legible: "Clínica Kinésica Ñuñoa" -> "clinica-kinesica-nunoa"."""
    # Separa las letras de sus tildes (á -> a + ´, ñ -> n + ~) y descarta las tildes.
    without_accents = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    # Todo lo que no sea letra o número se convierte en un guion.
    return re.sub(r"[^a-z0-9]+", "-", without_accents.lower()).strip("-")


def unique_slug(name: str, taken: Callable[[str], bool]) -> str:
    """URL a partir del nombre. Si ya está ocupada, agrega -2, -3… para diferenciar nombres iguales."""
    base = slugify(name)
    slug, number = base, 2
    while taken(slug):
        slug, number = f"{base}-{number}", number + 1
    return slug
