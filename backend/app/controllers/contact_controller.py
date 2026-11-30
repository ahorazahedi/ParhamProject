from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services import contact_service
from app.views.contact import (
    ContactCreate,
    ContactListResponse,
    ContactRead,
    ContactUpdate,
)

router = APIRouter(prefix="/contacts", tags=["contacts"])

DbSession = Annotated[Session, Depends(get_db)]


@router.get("", response_model=ContactListResponse)
def list_contacts(
    db: DbSession,
    search: str = "",
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 10,
) -> ContactListResponse:
    items, total = contact_service.list_contacts(db, search, page, page_size)
    return ContactListResponse(
        items=[ContactRead.model_validate(c) for c in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{contact_id}", response_model=ContactRead)
def get_contact(contact_id: int, db: DbSession) -> ContactRead:
    return ContactRead.model_validate(contact_service.get_contact(db, contact_id))


@router.post("", response_model=ContactRead, status_code=status.HTTP_201_CREATED)
def create_contact(data: ContactCreate, db: DbSession) -> ContactRead:
    return ContactRead.model_validate(contact_service.create_contact(db, data))


@router.put("/{contact_id}", response_model=ContactRead)
def update_contact(contact_id: int, data: ContactUpdate, db: DbSession) -> ContactRead:
    return ContactRead.model_validate(contact_service.update_contact(db, contact_id, data))


@router.delete("/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(contact_id: int, db: DbSession) -> Response:
    contact_service.delete_contact(db, contact_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
