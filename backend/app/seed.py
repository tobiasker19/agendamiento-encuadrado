"""Datos iniciales: 2 centros con todos los roles y una persona que pertenece a ambos."""

import click
from werkzeug.security import generate_password_hash

from app import db
from app.auth.models import User
from app.centers.models import Center, Membership, Role
from app.slug import slugify

PASSWORD = "clave123"

CENTERS = ["Centro Integral Alameda", "Clínica Kinésica Ñuñoa"]

# (nombre, correo, {centro: rol})
USERS = [
    ("Camila Rojas", "camila.rojas@centroalameda.cl", {"Centro Integral Alameda": Role.ADMIN}),
    ("Matías Fernández", "matias.fernandez@centroalameda.cl", {"Centro Integral Alameda": Role.PROFESSIONAL}),
    ("Carolina Pérez", "carolina.perez@centroalameda.cl", {"Centro Integral Alameda": Role.RECEPTIONIST}),
    (
        "Felipe Araya",
        "felipe.araya@kinenunoa.cl",
        {"Centro Integral Alameda": Role.PROFESSIONAL, "Clínica Kinésica Ñuñoa": Role.ADMIN},
    ),
    ("Ignacio Vera", "ignacio.vera@kinenunoa.cl", {"Clínica Kinésica Ñuñoa": Role.PROFESSIONAL}),
    ("Daniela Torres", "daniela.torres@kinenunoa.cl", {"Clínica Kinésica Ñuñoa": Role.RECEPTIONIST}),
    ("Tomás Silva", "tomas.silva@correo.cl", {}),  # Sin centro, para probar ese caso.
]


def load_initial_data() -> None:
    centers = {name: Center(name=name, slug=slugify(name)) for name in CENTERS}
    db.session.add_all(centers.values())

    # Se calcula una sola vez: el hash es lento a propósito, para dificultar ataques de fuerza bruta.
    password_hash = generate_password_hash(PASSWORD)

    for name, email, roles in USERS:
        user = User(name=name, email=email, password_hash=password_hash)
        db.session.add(user)
        for center_name, role in roles.items():
            db.session.add(Membership(user=user, center=centers[center_name], role=role))

    db.session.commit()


def delete_all_data() -> None:
    # Se borra en orden inverso a las dependencias: primero lo que apunta a otras tablas.
    db.session.query(Membership).delete()
    db.session.query(User).delete()
    db.session.query(Center).delete()
    db.session.commit()


@click.command("seed")
@click.option("--reset", is_flag=True, help="Borra todos los datos y vuelve a cargar los iniciales.")
def seed_command(reset: bool) -> None:
    """Carga los datos iniciales. Por defecto, solo si la base está vacía."""
    if reset:
        delete_all_data()
    elif db.session.query(User).first() is not None:
        click.echo("La base ya tiene datos, no se cargó nada. Usa --reset para reiniciarla.")
        return

    load_initial_data()
    click.echo(f"Datos iniciales cargados. Contraseña de todos los usuarios: {PASSWORD}")
