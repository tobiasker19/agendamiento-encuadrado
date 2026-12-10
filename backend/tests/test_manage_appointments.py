"""Gestionar la agenda desde la plataforma: agenda cerrada, agendar, reagendar y cancelar según el rol."""

from datetime import datetime

from app import clock, db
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
MON, TUE, THU = 0, 1, 3
PSYCHOLOGY = "Sesión de psicología"
PATIENT = {"name": "Pedro Soto", "email": "pedro@correo.cl", "phone": "+56 9 8765 4321", "comment": "Control"}


def public_times(client, day) -> list[str]:
    url = (
        f"/api/public/centers/{ALAMEDA_URL}/availability"
        f"?service_id={service_id(PSYCHOLOGY, ALAMEDA)}&professional_id={member_id(MATIAS, ALAMEDA)}"
    )
    return next((d["times"] for d in client.get(url).json["days"] if d["date"] == day.isoformat()), [])


def platform_day(client, day, professional: str = MATIAS, service: str = PSYCHOLOGY) -> dict:
    url = (
        f"/api/centers/{center_id(ALAMEDA)}/availability"
        f"?service_id={service_id(service, ALAMEDA)}&professional_id={member_id(professional, ALAMEDA)}"
    )
    return next((d for d in client.get(url).json["days"] if d["date"] == day.isoformat()), {})


def book_from_platform(client, starts_at: str, professional: str = MATIAS, service: str = PSYCHOLOGY):
    body = {
        "service_id": service_id(service, ALAMEDA),
        "professional_id": member_id(professional, ALAMEDA),
        "starts_at": starts_at,
        "patient": PATIENT,
    }
    return client.post(f"/api/centers/{center_id(ALAMEDA)}/appointments", json=body)


def save_reserved(client, professional: str, reserved: list[dict]):
    return client.put(f"/api/centers/{center_id(ALAMEDA)}/team/{member_id(professional, ALAMEDA)}/reserved", json={"reserved": reserved})


def matias_appointment(day, hour: str):
    return add_appointment(MATIAS, ALAMEDA, PSYCHOLOGY, datetime.fromisoformat(at(day, hour)))


def appointment_url(appointment_id: int, center: str = ALAMEDA) -> str:
    return f"/api/centers/{center_id(center)}/appointments/{appointment_id}"


# ---------- Agenda cerrada ----------


def test_reserved_hours_are_not_offered_publicly(client):
    # Matías atiende los jueves de 14:00 a 19:00, pero reservó de 14:00 a 16:00 para agendar él mismo.
    assert public_times(client, next_weekday(THU)) == ["16:00", "16:50", "17:40"]


def test_professional_sees_reserved_hours_in_the_platform(client, login):
    login(MATIAS)

    day = platform_day(client, next_weekday(THU))

    assert day["times"] == ["14:00", "14:50", "15:40", "16:30", "17:20", "18:10"]
    assert day["reserved"] == ["14:00", "14:50", "15:40"]


def test_patient_cannot_book_a_reserved_hour(client):
    body = {
        "service_id": service_id(PSYCHOLOGY, ALAMEDA),
        "professional_id": member_id(MATIAS, ALAMEDA),
        "starts_at": at(next_weekday(THU), "14:00"),
        "patient": PATIENT,
    }

    response = client.post(f"/api/public/centers/{ALAMEDA_URL}/appointments", json=body)

    assert response.status_code == 400


def test_professional_changes_own_reserved_hours(client, login):
    login(MATIAS)

    response = save_reserved(client, MATIAS, [{"weekday": TUE, "starts_at": "14:00", "ends_at": "15:00"}])

    assert response.status_code == 200
    assert response.json["reserved"] == [{"weekday": TUE, "starts_at": "14:00", "ends_at": "15:00"}]
    assert "14:00" not in public_times(client, next_weekday(TUE))
    assert "14:00" in public_times(client, next_weekday(THU))  # Ya no reserva los jueves


def test_reserved_hours_must_be_inside_availability(client, login):
    login(MATIAS)

    # Matías no atiende los lunes en la mañana.
    response = save_reserved(client, MATIAS, [{"weekday": MON, "starts_at": "09:00", "ends_at": "10:00"}])

    assert response.status_code == 400


def test_professional_cannot_change_reserved_hours_of_others(client, login):
    login(MATIAS)

    response = save_reserved(client, CAMILA, [{"weekday": MON, "starts_at": "09:00", "ends_at": "10:00"}])

    assert response.status_code == 403


def test_receptionist_cannot_reserve_hours(client, login):
    login(CAROLINA)

    assert save_reserved(client, MATIAS, []).status_code == 403


# ---------- Agendar desde la plataforma ----------


def test_professional_books_own_patient_in_a_reserved_hour(client, login):
    login(MATIAS)

    response = book_from_platform(client, at(next_weekday(THU), "14:00"))

    assert response.status_code == 201
    assert response.json["patient"]["name"] == "Pedro Soto"
    agenda = client.get(f"/api/centers/{center_id(ALAMEDA)}/appointments").json["appointments"]
    assert [a["id"] for a in agenda] == [response.json["id"]]


def test_professional_cannot_book_for_someone_else(client, login):
    login(MATIAS)

    response = book_from_platform(client, at(next_weekday(MON), "09:00"), professional=CAMILA, service="Consulta de medicina general")

    assert response.status_code == 403


def test_admin_books_for_another_professional(client, login):
    login(CAMILA)

    response = book_from_platform(client, at(next_weekday(THU), "14:00"))

    assert response.status_code == 201
    assert response.json["professional"]["name"] == "Matías Fernández"


def test_receptionist_cannot_book(client, login):
    login(CAROLINA)

    assert book_from_platform(client, at(next_weekday(THU), "16:00")).status_code == 403


def test_platform_booking_validates_patient_data(client, login):
    login(MATIAS)
    body = {
        "service_id": service_id(PSYCHOLOGY, ALAMEDA),
        "professional_id": member_id(MATIAS, ALAMEDA),
        "starts_at": at(next_weekday(THU), "14:00"),
        "patient": {**PATIENT, "email": "sin-arroba"},
    }

    response = client.post(f"/api/centers/{center_id(ALAMEDA)}/appointments", json=body)

    assert response.status_code == 400
    assert "email" in response.json["error"]["fields"]


# ---------- Reagendar ----------


def test_professional_reschedules_own_appointment(client, login):
    tuesday = next_weekday(TUE)
    appointment = matias_appointment(tuesday, "14:00")
    login(MATIAS)

    response = client.patch(appointment_url(appointment.id), json={"starts_at": at(tuesday, "16:30")})

    assert response.status_code == 200
    assert response.json["starts_at"] == at(tuesday, "16:30")
    assert response.json["ends_at"] == at(tuesday, "17:20")  # Mantiene la duración
    times = public_times(client, tuesday)
    assert "14:00" in times  # La hora anterior queda libre
    assert "16:30" not in times


def test_reschedule_does_not_offer_the_current_hour(client, login):
    tuesday = next_weekday(TUE)
    appointment = matias_appointment(tuesday, "14:00")
    login(MATIAS)
    url = (
        f"/api/centers/{center_id(ALAMEDA)}/availability?service_id={service_id(PSYCHOLOGY, ALAMEDA)}"
        f"&professional_id={member_id(MATIAS, ALAMEDA)}&appointment_id={appointment.id}"
    )

    day = next(d for d in client.get(url).json["days"] if d["date"] == tuesday.isoformat())

    # Elegir la misma hora no sería reagendar. La siguiente sí se ofrece.
    assert "14:00" not in day["times"]
    assert "14:50" in day["times"]


def test_reschedule_to_the_same_hour_is_rejected(client, login):
    tuesday = next_weekday(TUE)
    appointment = matias_appointment(tuesday, "14:00")
    login(MATIAS)

    response = client.patch(appointment_url(appointment.id), json={"starts_at": at(tuesday, "14:00")})

    assert response.status_code == 400


def test_reschedule_to_a_taken_hour_is_rejected(client, login):
    tuesday = next_weekday(TUE)
    appointment = matias_appointment(tuesday, "14:00")
    matias_appointment(tuesday, "16:30")
    login(MATIAS)

    response = client.patch(appointment_url(appointment.id), json={"starts_at": at(tuesday, "16:30")})

    assert response.status_code == 400


def test_professional_cannot_reschedule_others(client, login):
    monday = next_weekday(MON)
    appointment = add_appointment(CAMILA, ALAMEDA, "Consulta de medicina general", datetime.fromisoformat(at(monday, "09:00")))
    login(MATIAS)

    response = client.patch(appointment_url(appointment.id), json={"starts_at": at(monday, "10:00")})

    assert response.status_code == 403


def test_admin_reschedules_another_professionals_appointment(client, login):
    tuesday = next_weekday(TUE)
    appointment = matias_appointment(tuesday, "14:00")
    login(CAMILA)

    response = client.patch(appointment_url(appointment.id), json={"starts_at": at(tuesday, "14:50")})

    assert response.status_code == 200


# ---------- Citas que ya empezaron ----------


def started_appointment():
    """Una cita de Matías que empezó hoy a medianoche: siempre está en la agenda de hoy y ya empezó."""
    return matias_appointment(clock.today(), "00:00")


def test_started_appointment_cannot_be_rescheduled(client, login):
    appointment = started_appointment()
    login(MATIAS)

    response = client.patch(appointment_url(appointment.id), json={"starts_at": at(next_weekday(TUE), "14:00")})

    assert response.status_code == 400
    assert response.json["error"]["code"] == "appointment_started"


def test_started_appointment_cannot_be_cancelled(client, login):
    appointment = started_appointment()
    login(MATIAS)

    response = client.post(f"{appointment_url(appointment.id)}/cancel")

    assert response.status_code == 400
    assert response.json["error"]["code"] == "appointment_started"


def test_agenda_does_not_offer_to_manage_a_started_appointment(client, login):
    started_appointment()
    matias_appointment(next_weekday(TUE), "14:00")
    login(MATIAS)

    rows = client.get(f"/api/centers/{center_id(ALAMEDA)}/appointments").json["appointments"]

    assert [r["can_manage"] for r in rows] == [False, True]


# ---------- Lo acordado al agendar se mantiene ----------


def psychology_service() -> Service:
    return db.session.get(Service, service_id(PSYCHOLOGY, ALAMEDA))


def test_agenda_keeps_the_service_name_agreed_when_booking(client, login):
    matias_appointment(next_weekday(TUE), "14:00")
    psychology_service().name = "Psicoterapia individual"
    db.session.commit()
    login(MATIAS)

    response = client.get(f"/api/centers/{center_id(ALAMEDA)}/appointments")

    assert response.json["appointments"][0]["service"] == PSYCHOLOGY


def test_reschedule_keeps_the_agreed_duration_after_the_service_is_shortened(client, login):
    tuesday = next_weekday(TUE)
    appointment = matias_appointment(tuesday, "14:00")  # 50 minutos
    psychology_service().duration_minutes = 30
    db.session.commit()
    login(MATIAS)

    # Con 30 minutos cabría a las 18:30, pero la cita dura 50 y terminaría después de las 19:00.
    too_late = client.patch(appointment_url(appointment.id), json={"starts_at": at(tuesday, "18:30")})
    moved = client.patch(appointment_url(appointment.id), json={"starts_at": at(tuesday, "16:30")})

    assert too_late.status_code == 400
    assert moved.status_code == 200
    assert moved.json["ends_at"] == at(tuesday, "17:20")


def test_reschedule_offers_hours_for_the_agreed_duration(client, login):
    tuesday = next_weekday(TUE)
    appointment = matias_appointment(tuesday, "14:00")
    psychology_service().duration_minutes = 30
    db.session.commit()
    login(MATIAS)
    url = f"/api/centers/{center_id(ALAMEDA)}/availability?appointment_id={appointment.id}"

    day = next(d for d in client.get(url).json["days"] if d["date"] == tuesday.isoformat())

    # Bloques de 50 minutos desde las 14:00: la última hora que cabe antes de las 19:00 es las 18:10.
    assert "14:50" in day["times"]
    assert day["times"][-1] == "18:10"


def test_appointment_of_an_archived_service_can_be_rescheduled(client, login):
    tuesday = next_weekday(TUE)
    appointment = matias_appointment(tuesday, "14:00")
    login(CAMILA)
    client.delete(f"/api/centers/{center_id(ALAMEDA)}/services/{service_id(PSYCHOLOGY, ALAMEDA)}")
    login(MATIAS)
    # Lo mismo que pide la pantalla de reagendar.
    hours = client.get(
        f"/api/centers/{center_id(ALAMEDA)}/availability?service_id={service_id(PSYCHOLOGY, ALAMEDA)}"
        f"&professional_id={member_id(MATIAS, ALAMEDA)}&appointment_id={appointment.id}"
    )

    response = client.patch(appointment_url(appointment.id), json={"starts_at": at(tuesday, "16:30")})

    assert hours.status_code == 200
    assert response.status_code == 200
    assert response.json["service"] == PSYCHOLOGY


def test_reschedule_hours_of_another_centers_appointment_are_not_found(client, login):
    appointment = add_appointment(FELIPE, NUNOA, "Evaluación kinésica", datetime.fromisoformat(at(next_weekday(MON), "15:00")))
    login(CAMILA)

    response = client.get(f"/api/centers/{center_id(ALAMEDA)}/availability?appointment_id={appointment.id}")

    assert response.status_code == 404


# ---------- Cancelar ----------


def test_professional_cancels_own_appointment_and_the_hour_is_free_again(client, login):
    tuesday = next_weekday(TUE)
    appointment = matias_appointment(tuesday, "14:00")
    login(MATIAS)

    response = client.post(f"{appointment_url(appointment.id)}/cancel")

    assert response.status_code == 204
    assert client.get(f"/api/centers/{center_id(ALAMEDA)}/appointments").json["appointments"] == []
    assert "14:00" in public_times(client, tuesday)


def test_receptionist_cannot_cancel(client, login):
    appointment = matias_appointment(next_weekday(TUE), "14:00")
    login(CAROLINA)

    assert client.post(f"{appointment_url(appointment.id)}/cancel").status_code == 403


def test_admin_cancels_another_professionals_appointment(client, login):
    appointment = matias_appointment(next_weekday(TUE), "14:00")
    login(CAMILA)

    assert client.post(f"{appointment_url(appointment.id)}/cancel").status_code == 204


def test_cancelled_appointment_cannot_be_cancelled_again(client, login):
    appointment = matias_appointment(next_weekday(TUE), "14:00")
    login(MATIAS)
    client.post(f"{appointment_url(appointment.id)}/cancel")

    assert client.post(f"{appointment_url(appointment.id)}/cancel").status_code == 404


def test_appointment_of_another_center_is_not_found(client, login):
    # Camila es administradora de Alameda: no puede tocar una cita de Ñuñoa usando su centro.
    appointment = add_appointment(FELIPE, NUNOA, "Evaluación kinésica", datetime.fromisoformat(at(next_weekday(MON), "15:00")))
    login(CAMILA)

    assert client.post(f"{appointment_url(appointment.id)}/cancel").status_code == 404


def test_agenda_says_who_can_manage_each_appointment(client, login):
    matias_appointment(next_weekday(TUE), "14:00")

    login(MATIAS)
    assert [a["can_manage"] for a in client.get(f"/api/centers/{center_id(ALAMEDA)}/appointments").json["appointments"]] == [True]
    login(CAROLINA)
    assert [a["can_manage"] for a in client.get(f"/api/centers/{center_id(ALAMEDA)}/appointments").json["appointments"]] == [False]
