"""Reglas de horarios. Un tramo es (día de la semana, inicio, término), ej. (0, 09:00, 13:00) = lunes de 9 a 13."""

from datetime import time
from typing import NamedTuple

from app.errors import validation_error

WEEKDAY_NAMES = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]


class TimeRange(NamedTuple):
    weekday: int
    starts_at: time
    ends_at: time

    def minutes(self) -> int:
        return (self.ends_at.hour * 60 + self.ends_at.minute) - (self.starts_at.hour * 60 + self.starts_at.minute)

    def label(self) -> str:
        return f"{WEEKDAY_NAMES[self.weekday]} de {self.starts_at:%H:%M} a {self.ends_at:%H:%M}"


def parse_time(value) -> time:
    try:
        return time.fromisoformat(str(value))
    except ValueError:
        raise validation_error(f'"{value}" no es una hora válida. Usa el formato HH:MM.') from None


def parse_ranges(items) -> list[TimeRange]:
    """Convierte lo que llega en el JSON en tramos, revisando que cada uno sea posible y que no se crucen entre sí."""
    if not isinstance(items, list):
        raise validation_error("Envía una lista de tramos.")

    ranges = []
    for item in items:
        weekday = item.get("weekday") if isinstance(item, dict) else None
        if not isinstance(weekday, int) or isinstance(weekday, bool) or not 0 <= weekday <= 6:
            raise validation_error("Cada tramo necesita un día entre 0 (lunes) y 6 (domingo).")
        time_range = TimeRange(weekday, parse_time(item.get("starts_at")), parse_time(item.get("ends_at")))
        if time_range.starts_at >= time_range.ends_at:
            raise validation_error(f"El tramo del {time_range.label()} debe empezar antes de terminar.")
        ranges.append(time_range)

    ensure_no_overlaps(ranges)
    return sorted(ranges)


def overlaps(a: TimeRange, b: TimeRange) -> bool:
    """Dos tramos se cruzan si son el mismo día y uno empieza antes de que termine el otro. Tocarse (13:00 y 13:00) no es cruce."""
    return a.weekday == b.weekday and a.starts_at < b.ends_at and b.starts_at < a.ends_at


def ensure_no_overlaps(ranges: list[TimeRange]) -> None:
    ordered = sorted(ranges)
    for current, following in zip(ordered, ordered[1:]):
        if overlaps(current, following):
            raise validation_error(f"Los tramos del {current.label()} y {following.label()} se cruzan.")


def ensure_inside(ranges: list[TimeRange], allowed: list[TimeRange], message: str) -> None:
    """Cada tramo debe caber completo dentro de alguno de los permitidos (ej. la disponibilidad dentro del horario del centro)."""
    for time_range in ranges:
        fits = any(
            outer.weekday == time_range.weekday
            and outer.starts_at <= time_range.starts_at
            and time_range.ends_at <= outer.ends_at
            for outer in allowed
        )
        if not fits:
            raise validation_error(f"El {time_range.label()} {message}")


def longest_minutes(ranges: list[TimeRange]) -> int:
    """El tramo más largo, en minutos. Un servicio que dura más que esto nunca podría agendarse."""
    return max((time_range.minutes() for time_range in ranges), default=0)


def as_json(ranges) -> list[dict]:
    return [
        {"weekday": r.weekday, "starts_at": f"{r.starts_at:%H:%M}", "ends_at": f"{r.ends_at:%H:%M}"}
        for r in sorted(ranges, key=lambda r: (r.weekday, r.starts_at))
    ]
