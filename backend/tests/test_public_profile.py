"""Perfil público del centro: accesible sin sesión, solo con datos públicos."""

from sqlalchemy import select

from app import db
from app.centers.models import Center


def alameda_id() -> int:
    return db.session.scalar(select(Center.id).where(Center.name == "Centro Integral Alameda"))


def test_profile_is_public_and_shows_center_data(client):
    response = client.get("/api/public/centers/centro-integral-alameda")

    assert response.status_code == 200
    assert response.json["center"]["name"] == "Centro Integral Alameda"
    assert response.json["center"]["description"]
    assert {"weekday": 5, "starts_at": "09:00", "ends_at": "13:00"} in response.json["hours"]


def test_profile_lists_who_attends_with_specialty(client):
    professionals = client.get("/api/public/centers/centro-integral-alameda").json["professionals"]

    # La administradora también atiende; la recepcionista no aparece.
    assert [(p["name"], p["specialty"]) for p in professionals] == [
        ("Camila Rojas", "Medicina general"),
        ("Felipe Araya", "Kinesiología"),
        ("Matías Fernández", "Psicología"),
    ]


def test_profile_links_services_and_professionals_both_ways(client):
    data = client.get("/api/public/centers/centro-integral-alameda").json
    services = {s["name"]: s for s in data["services"]}
    matias = next(p for p in data["professionals"] if p["name"] == "Matías Fernández")

    # Se puede empezar por el servicio o por el profesional.
    assert matias["id"] in services["Evaluación inicial"]["professional_ids"]
    assert services["Evaluación inicial"]["id"] in matias["service_ids"]
    assert services["Evaluación inicial"]["price_clp"] == 0


def test_profile_does_not_expose_private_data(client):
    body = client.get("/api/public/centers/centro-integral-alameda").get_data(as_text=True)

    assert "@" not in body  # Ningún correo
    assert "role" not in body
    assert "receptionist" not in body


def test_unknown_center_is_not_found(client):
    response = client.get("/api/public/centers/no-existe")

    assert response.status_code == 404


def test_old_url_still_works_and_returns_the_new_one(client, login):
    login("camila.rojas@centroalameda.cl")
    client.patch(f"/api/centers/{alameda_id()}", json={"name": "Centro Alameda Sur"})
    client.post("/api/auth/logout")

    response = client.get("/api/public/centers/centro-integral-alameda")

    assert response.status_code == 200
    assert response.json["center"]["slug"] == "centro-alameda-sur"


def test_archived_service_is_not_shown(client, login):
    login("camila.rojas@centroalameda.cl")
    data = client.get("/api/public/centers/centro-integral-alameda").json
    psychology = next(s["id"] for s in data["services"] if s["name"] == "Sesión de psicología")
    client.delete(f"/api/centers/{alameda_id()}/services/{psychology}")

    names = [s["name"] for s in client.get("/api/public/centers/centro-integral-alameda").json["services"]]

    assert "Sesión de psicología" not in names
