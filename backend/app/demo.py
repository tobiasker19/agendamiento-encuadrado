"""Cuentas de ejemplo del login. Existe solo porque esta aplicación es una demo con datos iniciales.

Va aparte del login para que la autenticación no dependa de los datos de ejemplo: en un producto real
este archivo se borra y nada más cambia. La ruta sigue bajo /api/auth porque es parte de la pantalla de login.
"""

from flask import Blueprint
from sqlalchemy import select

from app import db
from app.auth.models import User
from app.seed import DEMO_ACCOUNTS, PASSWORD

demo = Blueprint("demo", __name__, url_prefix="/api/auth")


@demo.get("/demo-accounts")
def demo_accounts():
    """Una cuenta por rol y una con varios centros, para evaluar cada caso con un clic.

    Todas usan la contraseña del seed. Si alguna cuenta ya no existe en la base, simplemente no se muestra.
    """
    users = {u.email: u for u in db.session.scalars(select(User).where(User.email.in_([e for e, _, _ in DEMO_ACCOUNTS])))}
    return {
        "password": PASSWORD,
        "accounts": [
            {
                "label": label,
                "description": description,
                "name": users[email].name,
                "email": email,
                "avatar_url": users[email].avatar_url,
            }
            for email, label, description in DEMO_ACCOUNTS
            if email in users
        ],
    }
