"""La hora de la agenda: siempre la de Chile, sin importar en qué zona horaria corre el servidor.

El servidor de producción usa UTC (3 o 4 horas más que Chile). Si se usara su hora, a las 10:00 de Chile
el sistema creería que son las 13:00 y no ofrecería las horas de la mañana.
Las horas de la agenda se guardan sin zona horaria, por eso se devuelven así.
"""

from datetime import date, datetime
from zoneinfo import ZoneInfo

TIMEZONE = ZoneInfo("America/Santiago")


def now() -> datetime:
    return datetime.now(TIMEZONE).replace(tzinfo=None)


def today() -> date:
    return now().date()
