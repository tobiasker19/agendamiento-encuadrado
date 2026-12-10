"""Agendar: horas disponibles, reserva del paciente, cruces y la agenda en la plataforma."""

from datetime import date, datetime, timedelta

import pytest
from sqlalchemy.exc import IntegrityError

from app import db
from app.appointments.availability import available_slots
from app.appointments.models import Appointment
from app.centers.models import Membership, Role
from app.centers.permissions import ROLE_PERMISSIONS, Permission
from app.services.models import Service
from tests.helpers import (
    ALAMEDA,
    CAMILA,
    CAROLINA,
    FELIPE,
    MATIAS,
    NUNOA,
    add_appointment,
    at,
    center_id,
    member_id,
    next_weekday,
    service_id,
)

ALAMEDA_URL = "centro-integral-alameda"
NUNOA_URL = "clinica-kinesica-nunoa"
MON, TUE = 0, 1
PATIENT = {"name": "Ana Muñoz", "email": "ana@correo.cl", "phone": "+56 9 1234 5678", "comment": "Primera consulta"}


def times(client, slug: str, service: int, professional: int, day: date) -> list[str]:
    response = client.get(f"/api/public/centers/{slug}/availability?service_id={service}&professional_id={professional}")
    return next((d["times"] for d in response.json["days"] if d["date"] == day.isoformat()), [])


def book(client, slug: str, service: int, professional: int, starts_at: str, patient: dict | None = None):
    body = {"service_id": service, "professional_id": professional, "starts_at": starts_at, "patient": patient or PATIENT}
    return client.post(f"/api/public/centers/{slug}/appointments", json=body)


# ---------- Horas disponibles ----------


def test_slots_follow_the_service_duration_inside_availability(client):
    # Matías atiende los martes de 14:00 a 19:00. La sesión de psicología dura 50 minutos.
    tuesday = next_weekday(TUE)
    psychology = service_id("Sesión de psicología", ALAMEDA)

    result = times(client, ALAMEDA_URL, psychology, member_id(MATIAS, ALAMEDA), tuesday)

    assert result == ["14:00", "14:50", "15:40", "16:30", "17:20", "18:10"]


def test_no_slots_on_a_closed_day(client, login):
    monday = next_weekday(MON)
    login(CAMILA)
    client.put(f"/api/centers/{center_id(ALAMEDA)}/closures", json={"closures": [{"date": monday.isoformat()}]})

    result = times(client, ALAMEDA_URL, service_id("Consulta de medicina general", ALAMEDA), member_id(CAMILA, ALAMEDA), monday)

    assert result == []


def test_past_hours_are_not_offered(app):
    monday = next_weekday(MON)
    camila = db.session.get(Membership, member_id(CAMILA, ALAMEDA))
    consultation = db.session.get(Service, service_id("Consulta de medicina general", ALAMEDA))

    # Como si fueran las 10:10 de ese lunes: Camila atiende de 09:00 a 13:00, en bloques de 30 minutos.
    slots = available_slots(camila, consultation, now=datetime.combine(monday, datetime.min.time()) + timedelta(hours=10, minutes=10))

    assert [f"{t:%H:%M}" for t in slots[monday]] == ["10:30", "11:00", "11:30", "12:00", "12:30"]


def test_only_the_next_30_days_are_offered(client):
    response = client.get(
        f"/api/public/centers/{ALAMEDA_URL}/availability"
        f"?service_id={service_id('Sesión de psicología', ALAMEDA)}&professional_id={member_id(MATIAS, ALAMEDA)}"
    )

    last = max(date.fromisoformat(d["date"]) for d in response.json["days"])
    assert last < date.today() + timedelta(days=30)


def test_appointment_in_another_center_blocks_that_time(client):
    # Felipe atiende los lunes de 15:00 a 20:00 en Ñuñoa. Si ya tiene una cita a las 15:00 en Alameda, esa hora no se ofrece.
    monday = next_weekday(MON)
    add_appointment(FELIPE, ALAMEDA, "Sesión de kinesiología", datetime.combine(monday, datetime.min.time()) + timedelta(hours=15))

    result = times(client, NUNOA_URL, service_id("Evaluación kinésica", NUNOA), member_id(FELIPE, NUNOA), monday)

    # La cita de Alameda dura 45 minutos: el primer bloque libre empieza cuando termina.
    assert result[0] == "15:45"


def test_professional_must_offer_the_service(client):
    # Matías es psicólogo: no ofrece la consulta de medicina general.
    response = client.get(
        f"/api/public/centers/{ALAMEDA_URL}/availability"
        f"?service_id={service_id('Consulta de medicina general', ALAMEDA)}&professional_id={member_id(MATIAS, ALAMEDA)}"
    )

    assert response.status_code == 400


# ---------- Agendar ----------


def test_patient_books_and_the_hour_is_no_longer_offered(client):
    tuesday = next_weekday(TUE)
    psychology, matias = service_id("Sesión de psicología", ALAMEDA), member_id(MATIAS, ALAMEDA)

    response = book(client, ALAMEDA_URL, psychology, matias, at(tuesday, "14:50"))

    assert response.status_code == 201
    assert response.json["professional"] == "Matías Fernández"
    assert response.json["service"] == "Sesión de psicología"
    assert "14:50" not in times(client, ALAMEDA_URL, psychology, matias, tuesday)
    saved = db.session.get(Appointment, response.json["id"])
    assert saved.patient_phone == "+56912345678"  # Guardado en formato internacional
    assert saved.price_clp == 35000  # Copia del precio


def test_same_hour_cannot_be_booked_twice(client):
    tuesday = next_weekday(TUE)
    psychology, matias = service_id("Sesión de psicología", ALAMEDA), member_id(MATIAS, ALAMEDA)

    assert book(client, ALAMEDA_URL, psychology, matias, at(tuesday, "14:00")).status_code == 201
    second = book(client, ALAMEDA_URL, psychology, matias, at(tuesday, "14:00"))

    assert second.status_code == 400
    assert Appointment.query.count() == 1


def test_database_rejects_overlapping_appointments_even_across_centers(app):
    # La garantía final no depende de la API: PostgreSQL no guarda dos citas cruzadas de la misma persona.
    monday = datetime.combine(next_weekday(MON), datetime.min.time())
    add_appointment(FELIPE, ALAMEDA, "Sesión de kinesiología", monday + timedelta(hours=10))

    with pytest.raises(IntegrityError):
        add_appointment(FELIPE, NUNOA, "Evaluación kinésica", monday + timedelta(hours=10, minutes=30))
    db.session.rollback()


def test_two_patients_at_the_same_time_the_second_is_told_to_choose_another(client, monkeypatch):
    # Simula que ambos pasaron la revisión de horas libres al mismo tiempo: la base de datos decide quién se queda la hora.
    tuesday = next_weekday(TUE)
    psychology, matias = service_id("Sesión de psicología", ALAMEDA), member_id(MATIAS, ALAMEDA)
    add_appointment(MATIAS, ALAMEDA, "Sesión de psicología", datetime.fromisoformat(at(tuesday, "14:00")))
    monkeypatch.setattr("app.public.routes.ensure_available", lambda member, service, value: datetime.fromisoformat(value))

    response = book(client, ALAMEDA_URL, psychology, matias, at(tuesday, "14:00"))

    assert response.status_code == 409
    assert response.json["error"]["message"] == "Esa hora se acaba de tomar. Elige otra."


def test_unavailable_hour_has_its_own_code_to_choose_another(client):
    # El frontend usa el código para volver a elegir hora sin perder los datos del paciente.
    response = book(client, ALAMEDA_URL, service_id("Sesión de psicología", ALAMEDA), member_id(MATIAS, ALAMEDA), at(next_weekday(TUE), "09:00"))

    assert response.json["error"]["code"] == "slot_unavailable"


def test_archived_service_is_not_confused_with_an_unavailable_hour(client, login):
    psychology = service_id("Sesión de psicología", ALAMEDA)
    login(CAMILA)
    client.delete(f"/api/centers/{center_id(ALAMEDA)}/services/{psychology}")

    response = book(client, ALAMEDA_URL, psychology, member_id(MATIAS, ALAMEDA), at(next_weekday(TUE), "14:00"))

    assert response.status_code == 400
    assert response.json["error"]["code"] == "validation_error"


def test_hour_outside_availability_is_rejected(client):
    # Matías no atiende en la mañana.
    response = book(client, ALAMEDA_URL, service_id("Sesión de psicología", ALAMEDA), member_id(MATIAS, ALAMEDA), at(next_weekday(TUE), "09:00"))

    assert response.status_code == 400


@pytest.mark.parametrize(
    ("patient", "field"),
    [
        ({**PATIENT, "name": ""}, "name"),
        ({**PATIENT, "email": "ana-correo.cl"}, "email"),
        ({**PATIENT, "phone": "123"}, "phone"),
        ({**PATIENT, "comment": "a" * 301}, "comment"),
    ],
)
def test_invalid_patient_data_says_which_field(client, patient, field):
    response = book(
        client, ALAMEDA_URL, service_id("Sesión de psicología", ALAMEDA), member_id(MATIAS, ALAMEDA), at(next_weekday(TUE), "14:00"), patient
    )

    assert response.status_code == 400
    assert field in response.json["error"]["fields"]


def test_chilean_phone_without_country_code_is_accepted(client):
    patient = {**PATIENT, "phone": "9 1234 5678", "comment": ""}

    response = book(
        client, ALAMEDA_URL, service_id("Sesión de psicología", ALAMEDA), member_id(MATIAS, ALAMEDA), at(next_weekday(TUE), "14:00"), patient
    )

    assert response.status_code == 201


# ---------- Agenda en la plataforma ----------


@pytest.fixture
def alameda_appointments(client):
    """Una cita con Matías y otra con Camila, el próximo lunes y martes."""
    book(client, ALAMEDA_URL, service_id("Sesión de psicología", ALAMEDA), member_id(MATIAS, ALAMEDA), at(next_weekday(TUE), "14:00"))
    book(client, ALAMEDA_URL, service_id("Consulta de medicina general", ALAMEDA), member_id(CAMILA, ALAMEDA), at(next_weekday(MON), "09:00"))


def agenda(client, login, email: str, center: str = ALAMEDA):
    login(email)
    return client.get(f"/api/centers/{center_id(center)}/appointments")


def test_professional_sees_only_own_appointments(client, login, alameda_appointments):
    rows = agenda(client, login, MATIAS).json["appointments"]

    assert [r["professional"]["name"] for r in rows] == ["Matías Fernández"]
    assert rows[0]["patient"] == {"name": "Ana Muñoz", "phone": "+56912345678", "comment": "Primera consulta"}


def test_receptionist_sees_the_whole_center_without_comments(client, login, alameda_appointments):
    rows = agenda(client, login, CAROLINA).json["appointments"]

    assert len(rows) == 2
    assert all("comment" not in r["patient"] for r in rows)


def test_admin_sees_the_whole_center_with_comments(client, login, alameda_appointments):
    rows = agenda(client, login, CAMILA).json["appointments"]

    assert len(rows) == 2
    assert all(r["patient"]["comment"] == "Primera consulta" for r in rows)
    assert rows[0]["starts_at"] < rows[1]["starts_at"]  # Ordenadas por fecha


def test_comment_visibility_follows_the_permission_matrix(client, login, alameda_appointments, monkeypatch):
    # Si el rol recibe el permiso, ve los comentarios: la regla no depende del nombre del rol.
    monkeypatch.setitem(
        ROLE_PERMISSIONS, Role.RECEPTIONIST, ROLE_PERMISSIONS[Role.RECEPTIONIST] | {Permission.VIEW_PATIENT_COMMENTS}
    )

    rows = agenda(client, login, CAROLINA).json["appointments"]

    assert all(r["patient"]["comment"] == "Primera consulta" for r in rows)


def test_agenda_is_forbidden_without_an_agenda_permission(client, login, alameda_appointments, monkeypatch):
    monkeypatch.setitem(ROLE_PERMISSIONS, Role.RECEPTIONIST, frozenset({Permission.VIEW_CENTER}))

    assert agenda(client, login, CAROLINA).status_code == 403


def test_agenda_of_another_center_is_forbidden(client, login, alameda_appointments):
    assert agenda(client, login, CAMILA, NUNOA).status_code == 403
