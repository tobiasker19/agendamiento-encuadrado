"""Configuración común de los tests: base de datos de pruebas con los mismos datos iniciales del seed."""

import os

import pytest
from sqlalchemy import create_engine, text

from app import create_app, db
from app.seed import load_initial_data

TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL", "postgresql+psycopg://postgres:postgres@127.0.0.1:5434/agendamiento_test"
)


def ensure_test_database_exists() -> None:
    """Crea la base `agendamiento_test` si no existe, para que los tests funcionen sin pasos manuales."""
    server_url, database_name = TEST_DATABASE_URL.rsplit("/", 1)
    engine = create_engine(f"{server_url}/postgres", isolation_level="AUTOCOMMIT")
    with engine.connect() as connection:
        exists = connection.execute(
            text("SELECT 1 FROM pg_database WHERE datname = :name"), {"name": database_name}
        ).scalar()
        if not exists:
            connection.execute(text(f'CREATE DATABASE "{database_name}"'))
    engine.dispose()


@pytest.fixture(scope="session")
def app():
    ensure_test_database_exists()
    app = create_app({"TESTING": True, "SQLALCHEMY_DATABASE_URI": TEST_DATABASE_URL, "SECRET_KEY": "test"})
    with app.app_context():
        db.drop_all()
        db.create_all()
        yield app
        db.drop_all()


@pytest.fixture(autouse=True)
def initial_data(app):
    """Cada test parte con los datos iniciales y, al terminar, la base queda vacía para el siguiente."""
    load_initial_data()
    yield
    db.session.rollback()
    for table in reversed(db.metadata.sorted_tables):
        db.session.execute(table.delete())
    db.session.commit()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def login(client):
    """Inicia sesión con el correo indicado (todos usan la contraseña del seed)."""

    def _login(email: str):
        return client.post("/api/auth/login", json={"email": email, "password": "clave123"})

    return _login
