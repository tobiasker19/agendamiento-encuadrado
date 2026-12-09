"""Términos y condiciones: el Administrador los escribe, el paciente los acepta al agendar y la cita guarda la versión."""

from app import db
from app.appointments.models import Appointment
from tests.helpers import (
    ALAMEDA,
    CAMILA,
    CAROLINA,
    MATIAS,
    at,
    center_id,
    member_id,
    next_weekday,
    service_id,
)

ALAMEDA_URL = "centro-integral-alameda"
TUE = 1
PATIENT = {"name": "Ana Muñoz", "email": "ana@correo.cl", "phone": "+56 9 1234 5678", "comment": ""}
TERMS = "Las inasistencias sin aviso no tienen devolución."


def save_terms(client, content: str):
    return client.put(f"/api/centers/{center_id(ALAMEDA)}/terms", json={"content": content})


def public_terms(client):
    return client.get(f"/api/public/centers/{ALAMEDA_URL}").json["terms"]


def book(client, **extra):
    """Agenda con Matías el próximo martes a las 14:00, desde el perfil público."""
    body = {
        "service_id": service_id("Sesión de psicología", ALAMEDA),
        "professional_id": member_id(MATIAS, ALAMEDA),
        "starts_at": at(next_weekday(TUE), "14:00"),
        "patient": PATIENT,
        **extra,
    }
    return client.post(f"/api/public/centers/{ALAMEDA_URL}/appointments", json=body)


def setup_terms(client, login, content: str = TERMS) -> dict:
    """El Administrador guarda los TyC y cierra sesión, para seguir como paciente."""
    login(CAMILA)
    terms = save_terms(client, content).json["terms"]
    client.post("/api/auth/logout")
    return terms


# ---------- Editar ----------


def test_admin_saves_terms_and_the_profile_shows_them(client, login):
    login(CAMILA)

    response = save_terms(client, f"  {TERMS}  ")

    assert response.status_code == 200
    assert response.json["terms"]["version"] == 1
    assert response.json["terms"]["content"] == TERMS
    assert client.get(f"/api/centers/{center_id(ALAMEDA)}/settings").json["terms"]["content"] == TERMS
    assert public_terms(client)["content"] == TERMS


def test_only_a_change_creates_a_new_version(client, login):
    login(CAMILA)
    save_terms(client, TERMS)

    same = save_terms(client, TERMS).json["terms"]
    changed = save_terms(client, "Solo atendemos adultos.").json["terms"]

    # Guardar sin cambios no obliga a los pacientes a aceptar otra versión.
    assert same["version"] == 1
    assert changed["version"] == 2
    assert public_terms(client)["content"] == "Solo atendemos adultos."


def test_empty_terms_mean_the_center_has_none(client, login):
    setup_terms(client, login)
    login(CAMILA)

    response = save_terms(client, "   ")

    assert response.json["terms"] is None
    assert public_terms(client) is None


def test_terms_have_a_maximum_length(client, login):
    login(CAMILA)

    response = save_terms(client, "a" * 5001)

    assert response.status_code == 400
    assert "content" in response.json["error"]["fields"]


def test_only_the_admin_edits_terms(client, login):
    for email in (MATIAS, CAROLINA):
        login(email)
        assert save_terms(client, TERMS).status_code == 403


# ---------- Aceptar al agendar ----------


def test_booking_requires_accepting_the_terms(client, login):
    setup_terms(client, login)

    response = book(client)

    assert response.status_code == 400
    assert "terms" in response.json["error"]["fields"]
    assert db.session.query(Appointment).count() == 0


def test_booking_saves_the_accepted_version_and_when(client, login):
    terms = setup_terms(client, login)

    response = book(client, terms_id=terms["id"])

    assert response.status_code == 201
    appointment = db.session.get(Appointment, response.json["id"])
    assert appointment.terms_id == terms["id"]
    assert appointment.terms_accepted_at is not None


def test_terms_changed_while_booking_must_be_read_again(client, login):
    old = setup_terms(client, login)
    setup_terms(client, login, "Solo atendemos adultos.")

    response = book(client, terms_id=old["id"])

    assert response.status_code == 409
    assert response.json["error"]["code"] == "terms_changed"
    assert db.session.query(Appointment).count() == 0


def test_center_without_terms_books_without_accepting(client):
    response = book(client)

    assert response.status_code == 201
    assert db.session.get(Appointment, response.json["id"]).terms_id is None


def test_agenda_shows_which_version_the_patient_accepted(client, login):
    terms = setup_terms(client, login)
    book(client, terms_id=terms["id"])
    login(MATIAS)

    appointments = client.get(f"/api/centers/{center_id(ALAMEDA)}/appointments").json["appointments"]

    assert appointments[0]["terms_version"] == 1


def test_platform_booking_does_not_ask_for_terms(client, login):
    setup_terms(client, login)
    login(MATIAS)
    body = {
        "service_id": service_id("Sesión de psicología", ALAMEDA),
        "professional_id": member_id(MATIAS, ALAMEDA),
        "starts_at": at(next_weekday(TUE), "14:00"),
        "patient": PATIENT,
    }

    response = client.post(f"/api/centers/{center_id(ALAMEDA)}/appointments", json=body)

    # El paciente no está frente a la pantalla: el profesional agenda por él.
    assert response.status_code == 201
