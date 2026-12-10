def test_login_returns_user_and_centers(login):
    response = login("camila.rojas@centroalameda.cl")

    assert response.status_code == 200
    assert response.json["user"]["name"] == "Camila Rojas"
    [membership] = response.json["memberships"]
    assert membership["center"]["name"] == "Centro Integral Alameda"
    assert membership["center"]["slug"] == "centro-integral-alameda"
    assert membership["role"] == "admin"


def test_login_ignores_email_case_and_spaces(client):
    response = client.post(
        "/api/auth/login", json={"email": "  Camila.Rojas@CentroAlameda.cl ", "password": "clave123"}
    )

    assert response.status_code == 200


def test_login_wrong_password_and_unknown_email_get_the_same_message(client):
    wrong_password = client.post(
        "/api/auth/login", json={"email": "camila.rojas@centroalameda.cl", "password": "otra"}
    )
    unknown_email = client.post("/api/auth/login", json={"email": "nadie@correo.cl", "password": "clave123"})

    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json == unknown_email.json


def test_login_requires_email_and_password(client):
    response = client.post("/api/auth/login", json={})

    assert response.status_code == 400
    assert set(response.json["error"]["fields"]) == {"email", "password"}


def test_me_without_session_is_unauthenticated(client):
    response = client.get("/api/auth/me")

    assert response.status_code == 401
    assert response.json["error"]["code"] == "unauthenticated"
    # Los acentos viajan como texto legible, no como "ó".
    assert "sesión" in response.get_data(as_text=True)


def test_me_lists_every_center_with_its_role(client, login):
    login("felipe.araya@kinenunoa.cl")

    roles = {m["center"]["name"]: m["role"] for m in client.get("/api/auth/me").json["memberships"]}

    assert roles == {"Centro Integral Alameda": "professional", "Clínica Kinésica Ñuñoa": "admin"}


def test_user_without_centers_can_log_in(client, login):
    login("tomas.silva@correo.cl")

    assert client.get("/api/auth/me").json["memberships"] == []


def test_logout_ends_the_session(client, login):
    login("camila.rojas@centroalameda.cl")

    assert client.post("/api/auth/logout").status_code == 204
    assert client.get("/api/auth/me").status_code == 401


def test_login_without_remember_lasts_until_the_browser_closes(client):
    response = client.post("/api/auth/login", json={"email": "camila.rojas@centroalameda.cl", "password": "clave123"})

    assert "Expires=" not in response.headers["Set-Cookie"]


def test_login_with_remember_keeps_the_session(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "camila.rojas@centroalameda.cl", "password": "clave123", "remember": True},
    )

    assert "Expires=" in response.headers["Set-Cookie"]


def test_demo_accounts_show_one_example_per_role_and_one_with_several_centers(client):
    response = client.get("/api/auth/demo-accounts")

    assert response.status_code == 200
    assert response.json["password"] == "clave123"
    assert [(a["label"], a["name"]) for a in response.json["accounts"]] == [
        ("Administrador", "Camila Rojas"),
        ("Profesional", "Matías Fernández"),
        ("Recepcionista", "Carolina Pérez"),
        ("Varios centros", "Felipe Araya"),
    ]


def test_demo_accounts_can_log_in(client):
    accounts = client.get("/api/auth/demo-accounts").json

    for account in accounts["accounts"]:
        response = client.post("/api/auth/login", json={"email": account["email"], "password": accounts["password"]})
        assert response.status_code == 200


def test_update_own_bio_shows_in_public_profile(client, login):
    login("felipe.araya@kinenunoa.cl")

    response = client.patch("/api/auth/me", json={"bio": "  Kinesiólogo con 10 años de experiencia.  "})

    assert response.status_code == 200
    assert response.json["user"]["bio"] == "Kinesiólogo con 10 años de experiencia."
    profile = client.get("/api/public/professionals/felipe-araya").json
    assert profile["professional"]["bio"] == "Kinesiólogo con 10 años de experiencia."


def test_bio_has_a_maximum_length(client, login):
    login("felipe.araya@kinenunoa.cl")

    response = client.patch("/api/auth/me", json={"bio": "a" * 601})

    assert response.status_code == 400
    assert "bio" in response.json["error"]["fields"]


def test_receptionist_cannot_edit_a_bio_because_she_has_no_public_profile(client, login):
    login("carolina.perez@centroalameda.cl")

    response = client.patch("/api/auth/me", json={"bio": "Hola"})

    assert response.status_code == 403


def test_update_bio_requires_a_session(client):
    response = client.patch("/api/auth/me", json={"bio": "Hola"})

    assert response.status_code == 401
