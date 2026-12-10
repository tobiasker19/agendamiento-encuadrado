"""La hora de la agenda es la de Chile, aunque el servidor esté en UTC."""

from datetime import UTC, datetime, timedelta

from app import clock


def test_now_is_chile_time_not_utc():
    utc = datetime.now(UTC).replace(tzinfo=None)

    # Chile está 3 horas detrás de UTC en verano y 4 en invierno.
    assert timedelta(hours=3) - timedelta(minutes=1) < utc - clock.now() < timedelta(hours=4, minutes=1)


def test_today_is_the_date_of_now():
    assert clock.today() == clock.now().date()
