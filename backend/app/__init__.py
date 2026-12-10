import os
from datetime import timedelta

from flask import Flask
from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import MetaData

# Nombres predecibles para índices y restricciones, así las migraciones pueden
# modificarlos o eliminarlos después sin depender del nombre que invente PostgreSQL.
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}

db = SQLAlchemy(metadata=MetaData(naming_convention=NAMING_CONVENTION))
migrate = Migrate()


def database_url(url: str | None) -> str | None:
    """Usa psycopg 3 aunque la URL venga como `postgresql://`, que es como la entrega Neon."""
    if url and url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


def create_app(config: dict | None = None):
    """Crea la aplicación. `config` permite reemplazar valores, por ejemplo la base de datos en los tests."""
    app = Flask(__name__)
    # Las respuestas JSON muestran "ó" en vez de "ó": más legibles al revisar la API.
    app.json.ensure_ascii = False
    app.config["SQLALCHEMY_DATABASE_URI"] = database_url(os.environ.get("DATABASE_URL"))
    app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY")
    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
        # Si la base no responde en 10 segundos, se informa el error en vez de quedar esperando.
        # Alcanza para que Neon despierte la base cuando estaba suspendida por inactividad.
        "connect_args": {"connect_timeout": 10},
        # Neon cierra las conexiones inactivas: se revisa cada una antes de usarla.
        "pool_pre_ping": True,
    }
    # La cookie de sesión no se envía en peticiones que vienen desde otros sitios.
    app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
    # En producción (HTTPS) la cookie de sesión solo viaja cifrada.
    app.config["SESSION_COOKIE_SECURE"] = os.environ.get("SESSION_COOKIE_SECURE") == "true"
    # Duración de la sesión cuando se marca "Recordarme".
    app.config["PERMANENT_SESSION_LIFETIME"] = timedelta(days=30)
    app.config.update(config or {})
    # Sin clave no se puede firmar la cookie de sesión: mejor no arrancar que fallar recién al iniciar sesión.
    if not app.config["SECRET_KEY"]:
        raise RuntimeError("Falta la variable de entorno SECRET_KEY (ver backend/.env.example).")

    db.init_app(app)
    migrate.init_app(app, db)

    # Importar las rutas también registra las tablas que usan, para las migraciones.
    from app.appointments.routes import appointments
    from app.auth.routes import auth
    from app.centers.routes import centers
    from app.demo import demo
    from app.errors import register_error_handlers
    from app.frontend import register_frontend
    from app.health import health
    from app.public.routes import public
    from app.schedules.routes import schedules
    from app.seed import seed_command
    from app.services.routes import services

    for blueprint in (health, auth, demo, centers, schedules, services, public, appointments):
        app.register_blueprint(blueprint)
    register_error_handlers(app)
    register_frontend(app)
    app.cli.add_command(seed_command)

    return app
