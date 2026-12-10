"""La aplicación en general: configuración obligatoria y peticiones mal formadas."""

import pytest

from app import create_app
from tests.helpers import ALAMEDA, center_id

ALAMEDA_URL = "centro-integral-alameda"


def test_app_does_not_start_without_secret_key(monkeypatch):
    monkeypatch.delenv("SECRET_KEY", raising=False)

    with pytest.raises(RuntimeError, match="SECRET_KEY"):
        create_app({"SECRET_KEY": None})


@pytest.mark.parametrize(
    "method, url",
    [
        ("post", "/api/auth/login"),
        ("post", f"/api/public/centers/{ALAMEDA_URL}/appointments"),
    ],
)
def test_json_that_is_not_an_object_is_a_400_not_a_500(client, method, url):
    response = getattr(client, method)(url, json=[1, 2, 3])

    assert response.status_code == 400
    assert response.json["error"]["code"] == "validation_error"


def test_json_list_on_a_private_endpoint_is_a_400(client, login):
    login("camila.rojas@centroalameda.cl")

    response = client.patch(f"/api/centers/{center_id(ALAMEDA)}", json=["Nuevo nombre"])

    assert response.status_code == 400
