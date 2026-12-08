import os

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


def create_app(config: dict | None = None):
    """Crea la aplicación. `config` permite reemplazar valores, por ejemplo la base de datos en los tests."""
    app = Flask(__name__)
    # Las respuestas JSON muestran "ó" en vez de "ó": más legibles al revisar la API.
    app.json.ensure_ascii = False
    app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get("DATABASE_URL")
    app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY")
    # Si la base no responde en 3 segundos, se informa el error en vez de quedar esperando.
    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {"connect_args": {"connect_timeout": 3}}
    # La cookie de sesión no se envía en peticiones que vienen desde otros sitios.
    app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
    app.config.update(config or {})

    db.init_app(app)
    migrate.init_app(app, db)

    # Importar las rutas también registra las tablas que usan, para las migraciones.
    from app.auth.routes import auth
    from app.centers.routes import centers
    from app.health import health
    from app.schedules import models as _schedules  # noqa: F401  (tablas aún sin rutas)
    from app.services import models as _services  # noqa: F401
    from app.seed import seed_command

    app.register_blueprint(health)
    app.register_blueprint(auth)
    app.register_blueprint(centers)
    app.cli.add_command(seed_command)

    return app
