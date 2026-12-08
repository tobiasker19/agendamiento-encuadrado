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


def create_app():
    app = Flask(__name__)
    app.config["SQLALCHEMY_DATABASE_URI"] = os.environ["DATABASE_URL"]
    app.config["SECRET_KEY"] = os.environ["SECRET_KEY"]
    # Si la base no responde en 3 segundos, se informa el error en vez de quedar esperando.
    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {"connect_args": {"connect_timeout": 3}}

    db.init_app(app)
    migrate.init_app(app, db)

    from app import models  # noqa: F401  (registra las tablas para las migraciones)
    from app.routes import api
    from app.seed import seed_command

    app.register_blueprint(api)
    app.cli.add_command(seed_command)

    return app
