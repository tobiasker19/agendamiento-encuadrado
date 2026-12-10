"""Cómo se entrega un servicio en la API: igual en la configuración, el perfil público y el de cada profesional."""

from app.services.models import Service


def serialize_service(service: Service) -> dict:
    return {
        "id": service.id,
        "category": service.category,
        "name": service.name,
        "price_clp": service.price_clp,
        "duration_minutes": service.duration_minutes,
        "professional_ids": sorted(m.id for m in service.professionals),
    }
