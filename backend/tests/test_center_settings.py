"""Configuración del centro: datos, horario, días cerrados, disponibilidad de profesionales y servicios."""

import pytest
from sqlalchemy import select

from app import db
from app.auth.models import User
from app.centers.models import Center, CenterSlug, Membership
from app.services.models import Service

ALAMEDA = "Centro Integral Alameda"
NUNOA = "Clínica Kinésica Ñuñoa"
CAMILA = "camila.rojas@centroalameda.cl"  # Administradora de Alameda
MATIAS = "matias.fernandez@centroalameda.cl"  # Profesional de Alameda
CAROLINA = "carolina.perez@centroalameda.cl"  # Recepcionista de Alameda
FELIPE = "felipe.araya@kinenunoa.cl"  # Profesional en Alameda, administrador en Ñuñoa
IGNACIO = "ignacio.vera@kinenunoa.cl"  # Profesional de Ñuñoa


def center_id(name: str) -> int:
    return db.session.scalar(select(Center.id).where(Center.name == name))


def member_id(email: str, center: str) -> int:
    return db.session.scalar(
        select(Membership.id).join(User).join(Center).where(User.email == email, Center.name == center)
    )


def service_id(name: str, center: str) -> int:
    return db.session.scalar(select(Service.id).join(Center).where(Service.name == name, Center.name == center))


def weekdays(starts_at: str, ends_at: str) -> list[dict]:
    return [{"weekday": d, "starts_at": starts_at, "ends_at": ends_at} for d in range(5)]


# ---------- Permisos ----------


@pytest.mark.parametrize("email", [MATIAS, CAROLINA])
def test_only_admin_can_change_settings(client, login, email):
    login(email)
    alameda = center_id(ALAMEDA)

    assert client.get(f"/api/centers/{alameda}/settings").status_code == 403
    assert client.patch(f"/api/centers/{alameda}", json={"name": "Otro"}).status_code == 403
    assert client.put(f"/api/centers/{alameda}/hours", json={"hours": []}).status_code == 403
    assert client.post(f"/api/centers/{alameda}/services", json={}).status_code == 403


def test_admin_cannot_change_another_center(client, login):
    login(CAMILA)

    response = client.patch(f"/api/centers/{center_id(NUNOA)}", json={"name": "Otro"})

    assert response.status_code == 403


def test_settings_include_everything_the_screen_needs(client, login):
    login(CAMILA)

    data = client.get(f"/api/centers/{center_id(ALAMEDA)}/settings").json

    assert data["center"]["name"] == ALAMEDA
    assert {"weekday": 0, "starts_at": "09:00", "ends_at": "13:00"} in data["hours"]
    assert [c["reason"] for c in data["closures"]] == ["Navidad", "Año Nuevo"]
    # Solo quienes atienden: Camila (admin), Felipe y Matías. La recepcionista no aparece.
    assert [m["name"] for m in data["team"]] == ["Camila Rojas", "Felipe Araya", "Matías Fernández"]
    assert len(data["services"]) == 5


# ---------- Nombre, descripción y URL ----------


def test_rename_changes_url_and_keeps_the_old_one(client, login):
    login(CAMILA)

    response = client.patch(f"/api/centers/{center_id(ALAMEDA)}", json={"name": "Centro Alameda Sur"})

    assert response.status_code == 200
    assert response.json["slug"] == "centro-alameda-sur"
    old = db.session.scalar(select(CenterSlug.slug).where(CenterSlug.center_id == center_id("Centro Alameda Sur")))
    assert old == "centro-integral-alameda"


def test_same_name_as_another_center_gets_a_number(client, login):
    login(FELIPE)  # Administrador de Ñuñoa

    response = client.patch(f"/api/centers/{center_id(NUNOA)}", json={"name": ALAMEDA})

    assert response.json["slug"] == "centro-integral-alameda-2"


def test_changing_only_accents_keeps_the_url(client, login):
    login(CAMILA)

    response = client.patch(f"/api/centers/{center_id(ALAMEDA)}", json={"name": "Centro Integral Alaméda"})

    assert response.json["slug"] == "centro-integral-alameda"


def test_description_max_400_characters(client, login):
    login(CAMILA)
    alameda = center_id(ALAMEDA)

    assert client.patch(f"/api/centers/{alameda}", json={"description": "a" * 400}).status_code == 200
    response = client.patch(f"/api/centers/{alameda}", json={"description": "a" * 401})
    assert response.status_code == 400
    assert "description" in response.json["error"]["fields"]


def test_name_is_required(client, login):
    login(CAMILA)

    response = client.patch(f"/api/centers/{center_id(ALAMEDA)}", json={"name": "   "})

    assert response.status_code == 400
    assert "name" in response.json["error"]["fields"]


# ---------- Horario del centro ----------


def test_hours_can_differ_by_day_with_a_lunch_break(client, login):
    login(CAMILA)
    hours = weekdays("09:00", "13:00") + weekdays("14:00", "18:00") + [{"weekday": 5, "starts_at": "10:00", "ends_at": "12:00"}]

    response = client.put(f"/api/centers/{center_id(ALAMEDA)}/hours", json={"hours": hours})

    assert response.status_code == 200
    assert len(response.json["hours"]) == 11


@pytest.mark.parametrize(
    "hours",
    [
        [{"weekday": 0, "starts_at": "13:00", "ends_at": "09:00"}],  # Termina antes de empezar
        [{"weekday": 7, "starts_at": "09:00", "ends_at": "13:00"}],  # Día que no existe
        [{"weekday": 0, "starts_at": "9 am", "ends_at": "13:00"}],  # Hora mal escrita
        [  # Tramos que se cruzan
            {"weekday": 0, "starts_at": "09:00", "ends_at": "13:00"},
            {"weekday": 0, "starts_at": "12:00", "ends_at": "15:00"},
        ],
    ],
)
def test_invalid_hours_are_rejected(client, login, hours):
    login(CAMILA)

    response = client.put(f"/api/centers/{center_id(ALAMEDA)}/hours", json={"hours": hours})

    assert response.status_code == 400


def test_hours_too_short_for_a_service_are_rejected(client, login):
    login(CAMILA)
    # "Sesión de psicología" dura 50 minutos: no cabe en tramos de 45.
    hours = weekdays("09:00", "09:45")

    response = client.put(f"/api/centers/{center_id(ALAMEDA)}/hours", json={"hours": hours})

    assert response.status_code == 400
    assert "Sesión de psicología" in response.json["error"]["message"]


# ---------- Días cerrados ----------


def test_closures_are_replaced(client, login):
    login(CAMILA)
    closures = [{"date": "2027-09-18", "reason": "Fiestas Patrias"}, {"date": "2027-09-19", "reason": ""}]

    response = client.put(f"/api/centers/{center_id(ALAMEDA)}/closures", json={"closures": closures})

    assert response.status_code == 200
    assert [c["date"] for c in response.json["closures"]] == ["2027-09-18", "2027-09-19"]


def test_closure_with_invalid_date_is_rejected(client, login):
    login(CAMILA)

    response = client.put(f"/api/centers/{center_id(ALAMEDA)}/closures", json={"closures": [{"date": "18-09"}]})

    assert response.status_code == 400


# ---------- Disponibilidad y especialidad de quien atiende ----------


def test_admin_sets_availability_and_specialty(client, login):
    login(CAMILA)
    matias = member_id(MATIAS, ALAMEDA)
    body = {"specialty": "Psicología clínica", "availability": [{"weekday": 1, "starts_at": "15:00", "ends_at": "18:00"}]}

    response = client.put(f"/api/centers/{center_id(ALAMEDA)}/team/{matias}", json=body)

    assert response.status_code == 200
    assert response.json["specialty"] == "Psicología clínica"
    assert response.json["availability"] == body["availability"]


def test_availability_outside_center_hours_is_rejected(client, login):
    login(CAMILA)
    matias = member_id(MATIAS, ALAMEDA)
    # Alameda abre a las 09:00 y cierra para almorzar de 13:00 a 14:00.
    for starts_at, ends_at in [("08:00", "10:00"), ("12:00", "15:00")]:
        body = {"availability": [{"weekday": 0, "starts_at": starts_at, "ends_at": ends_at}]}
        response = client.put(f"/api/centers/{center_id(ALAMEDA)}/team/{matias}", json=body)
        assert response.status_code == 400


def test_availability_cannot_overlap_another_center_and_does_not_say_which(client, login):
    # Felipe atiende los lunes de 09:00 a 13:00 en Alameda. El admin de Ñuñoa (Felipe mismo) intenta asignarle el lunes en la mañana.
    login(FELIPE)
    felipe_nunoa = member_id(FELIPE, NUNOA)
    body = {"availability": [{"weekday": 0, "starts_at": "10:00", "ends_at": "12:00"}]}

    response = client.put(f"/api/centers/{center_id(NUNOA)}/team/{felipe_nunoa}", json=body)

    assert response.status_code == 409
    assert response.json["error"]["message"] == "El lunes de 10:00 a 12:00 está ocupado en otro centro."
    assert "Alameda" not in response.get_data(as_text=True)


def test_receptionist_has_no_availability(client, login):
    login(CAMILA)
    carolina = member_id(CAROLINA, ALAMEDA)

    response = client.put(f"/api/centers/{center_id(ALAMEDA)}/team/{carolina}", json={"availability": []})

    assert response.status_code == 404


def test_cannot_edit_someone_from_another_center(client, login):
    login(CAMILA)
    ignacio = member_id(IGNACIO, NUNOA)

    response = client.put(f"/api/centers/{center_id(ALAMEDA)}/team/{ignacio}", json={"specialty": "X"})

    assert response.status_code == 404


# ---------- Servicios ----------


def new_service(**overrides) -> dict:
    data = {"category": "Nutrición", "name": "Consulta nutricional", "price_clp": 30000, "duration_minutes": 45}
    return {**data, **overrides}


def test_create_service_offered_by_some_professionals(client, login):
    login(CAMILA)
    professionals = [member_id(CAMILA, ALAMEDA), member_id(MATIAS, ALAMEDA)]

    response = client.post(
        f"/api/centers/{center_id(ALAMEDA)}/services", json=new_service(professional_ids=professionals)
    )

    assert response.status_code == 201
    assert response.json["professional_ids"] == sorted(professionals)


def test_free_service_is_valid(client, login):
    login(CAMILA)
    body = new_service(price_clp=0, professional_ids=[member_id(CAMILA, ALAMEDA)])

    assert client.post(f"/api/centers/{center_id(ALAMEDA)}/services", json=body).status_code == 201


@pytest.mark.parametrize(
    ("overrides", "field"),
    [
        ({"name": ""}, "name"),
        ({"price_clp": -1}, "price_clp"),
        ({"price_clp": 1500.5}, "price_clp"),  # Siempre pesos enteros
        ({"duration_minutes": 0}, "duration_minutes"),
        ({"duration_minutes": 301}, "duration_minutes"),  # El tramo más largo de Alameda es de 14:00 a 19:00 (300 min)
        ({"professional_ids": []}, "professional_ids"),
    ],
)
def test_invalid_service_is_rejected(client, login, overrides, field):
    login(CAMILA)
    body = new_service(**{"professional_ids": [member_id(CAMILA, ALAMEDA)], **overrides})

    response = client.post(f"/api/centers/{center_id(ALAMEDA)}/services", json=body)

    assert response.status_code == 400
    assert field in response.json["error"]["fields"]


def test_service_cannot_be_offered_by_someone_who_does_not_attend_here(client, login):
    login(CAMILA)
    # Carolina es recepcionista e Ignacio es de otro centro.
    for email, center in [(CAROLINA, ALAMEDA), (IGNACIO, NUNOA)]:
        body = new_service(professional_ids=[member_id(CAMILA, ALAMEDA), member_id(email, center)])
        response = client.post(f"/api/centers/{center_id(ALAMEDA)}/services", json=body)
        assert response.status_code == 400


def test_edit_service(client, login):
    login(CAMILA)
    psychology = service_id("Sesión de psicología", ALAMEDA)
    body = new_service(name="Sesión de psicología", price_clp=38000, professional_ids=[member_id(MATIAS, ALAMEDA)])

    response = client.put(f"/api/centers/{center_id(ALAMEDA)}/services/{psychology}", json=body)

    assert response.status_code == 200
    assert response.json["price_clp"] == 38000


def test_deleting_a_service_archives_it(client, login):
    login(CAMILA)
    alameda = center_id(ALAMEDA)
    psychology = service_id("Sesión de psicología", ALAMEDA)

    assert client.delete(f"/api/centers/{alameda}/services/{psychology}").status_code == 204

    names = [s["name"] for s in client.get(f"/api/centers/{alameda}/settings").json["services"]]
    assert "Sesión de psicología" not in names
    assert db.session.get(Service, psychology).archived_at is not None  # Sigue en la base, para las citas que lo usan.


def test_cannot_edit_a_service_from_another_center(client, login):
    login(CAMILA)
    nunoa_service = service_id("Vendaje funcional", NUNOA)
    body = new_service(professional_ids=[member_id(CAMILA, ALAMEDA)])

    response = client.put(f"/api/centers/{center_id(ALAMEDA)}/services/{nunoa_service}", json=body)

    assert response.status_code == 404
