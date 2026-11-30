from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.errors import NotFoundError
from app.models import Contact
from app.views.contact import ContactCreate, ContactUpdate


def list_contacts(
    db: Session, search: str | None, page: int, page_size: int
) -> tuple[list[Contact], int]:
    filters = []
    term = (search or "").strip()
    if term:
        filters.append(
            or_(
                Contact.first_name.icontains(term, autoescape=True),
                Contact.phone_number.icontains(term, autoescape=True),
            )
        )
    total = db.scalar(select(func.count()).select_from(Contact).where(*filters)) or 0
    stmt = (
        select(Contact)
        .where(*filters)
        .order_by(Contact.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return list(db.scalars(stmt)), total


def get_contact(db: Session, contact_id: int) -> Contact:
    contact = db.get(Contact, contact_id)
    if contact is None:
        raise NotFoundError("Contact not found")
    return contact


def create_contact(db: Session, data: ContactCreate) -> Contact:
    contact = Contact(first_name=data.first_name, phone_number=data.phone_number)
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return contact


def update_contact(db: Session, contact_id: int, data: ContactUpdate) -> Contact:
    contact = get_contact(db, contact_id)
    contact.first_name = data.first_name
    contact.phone_number = data.phone_number
    db.commit()
    db.refresh(contact)
    return contact


def delete_contact(db: Session, contact_id: int) -> None:
    contact = get_contact(db, contact_id)
    db.delete(contact)
    db.commit()
