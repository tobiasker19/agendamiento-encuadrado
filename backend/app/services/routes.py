"""Servicios del centro: crear, editar y eliminar (archivar). Solo el Administrador los gestiona."""

from datetime import datetime

from flask import Blueprint, request
from sqlalchemy import select

from app import db
from app.centers.models import Membership
from app.centers.permissions import Permission, require_permission
from app.errors import not_found
from app.services.models import Service
from app.services.rules import clean_service

services = Blueprint("services", __name__, url_prefix="/api/centers")


def active_services(center_id: int) -> list[Service]:
    """Los servicios que se ofrecen hoy (sin los archivados), agrupados por categoría y ordenados por nombre."""
    return list(
        db.session.scalars(
            select(Service)
            .where(Service.center_id == center_id, Service.archived_at.is_(None))
            .order_by(Service.category, Service.name)
        )
    )


def serialize_service(service: Service) -> dict:
    return {
        "id": service.id,
        "category": service.category,
        "name": service.name,
        "price_clp": service.price_clp,
        "duration_minutes": service.duration_minutes,
        "professional_ids": sorted(m.id for m in service.professionals),
    }


def find_service(center_id: int, service_id: int) -> Service:
    """Un servicio activo de este centro. Si es de otro centro o está archivado, no existe para esta petición."""
    service = db.session.get(Service, service_id)
    if service is None or service.center_id != center_id or service.archived_at is not None:
        raise not_found("Ese servicio no existe en este centro.")
    return service


@services.post("/<int:center_id>/services")
@require_permission(Permission.MANAGE_SERVICES)
def create_service(center_id: int, membership: Membership):
    service = Service(center_id=center_id, **clean_service(request.get_json(silent=True) or {}, center_id))
    db.session.add(service)
    db.session.commit()
    return serialize_service(service), 201


@services.put("/<int:center_id>/services/<int:service_id>")
@require_permission(Permission.MANAGE_SERVICES)
def update_service(center_id: int, service_id: int, membership: Membership):
    """Edita el servicio. Las citas ya agendadas guardan su propia copia del precio y la duración, así que no cambian."""
    service = find_service(center_id, service_id)
    for field, value in clean_service(request.get_json(silent=True) or {}, center_id).items():
        setattr(service, field, value)
    db.session.commit()
    return serialize_service(service)


@services.delete("/<int:center_id>/services/<int:service_id>")
@require_permission(Permission.MANAGE_SERVICES)
def delete_service(center_id: int, service_id: int, membership: Membership):
    """Eliminar archiva: deja de ofrecerse, pero las citas que lo usan siguen válidas."""
    find_service(center_id, service_id).archived_at = datetime.now()
    db.session.commit()
    return "", 204
