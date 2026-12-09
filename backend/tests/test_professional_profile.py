"""Perfil público de cada profesional (/p/<nombre>): accesible sin sesión, con sus servicios en cada centro."""

from app import db
from app.auth.models import User, user_slug
from tests.helpers import ALAMEDA, NUNOA, member_id


def profile(client, slug: str):
    return client.get(f"/api/public/professionals/{slug}")


def test_profile_is_public_with_name_bio_and_image(client):
    response = profile(client, "camila-rojas")

    assert response.status_code == 200
    professional = response.json["professional"]
    assert professional["name"] == "Camila Rojas"
    assert professional["bio"]
    assert professional["avatar_url"].endswith(".webp")


def test_profile_lists_services_in_each_center(client):
    centers = profile(client, "felipe-araya").json["centers"]

    # Felipe atiende en dos centros, con una especialidad distinta en cada uno.
    assert [(c["name"], c["specialty"]) for c in centers] == [
        ("Centro Integral Alameda", "Kinesiología"),
        ("Clínica Kinésica Ñuñoa", "Kinesiología deportiva"),
    ]
    alameda, nunoa = centers
    assert alameda["professional_id"] == member_id("felipe.araya@kinenunoa.cl", ALAMEDA)
    assert nunoa["professional_id"] == member_id("felipe.araya@kinenunoa.cl", NUNOA)
    # Solo los servicios que él ofrece.
    assert all(alameda["professional_id"] in s["professional_ids"] for s in alameda["services"])
    assert alameda["services"]


def test_profile_does_not_expose_private_data(client):
    body = profile(client, "camila-rojas").get_data(as_text=True)

    assert "@" not in body  # Ningún correo
    assert "\"role\"" not in body  # Ningún rol (la clave JSON; "controles" puede aparecer en la biografía)


def test_receptionist_has_no_public_profile(client):
    assert profile(client, "carolina-perez").status_code == 404


def test_unknown_profile_is_not_found(client):
    assert profile(client, "no-existe").status_code == 404


def test_center_profile_links_to_each_professional(client):
    professionals = client.get("/api/public/centers/centro-integral-alameda").json["professionals"]

    assert {p["name"]: p["slug"] for p in professionals}["Matías Fernández"] == "matias-fernandez"


def test_same_name_gets_a_different_url(app):
    db.session.add(User(name="Camila Rojas", email="otra.camila@correo.cl", password_hash="x", slug=user_slug("Camila Rojas")))
    db.session.commit()

    assert db.session.query(User.slug).filter(User.email == "otra.camila@correo.cl").scalar() == "camila-rojas-2"
