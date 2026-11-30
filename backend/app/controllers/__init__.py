"""HTTP controllers (the C in MVC). Register every controller router here."""

from fastapi import APIRouter

from app.controllers import contact_controller, health_controller

api_router = APIRouter(prefix="/api")
api_router.include_router(contact_controller.router)
api_router.include_router(health_controller.router)
