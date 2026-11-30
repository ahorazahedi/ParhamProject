from datetime import datetime

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.models import Contact


def _add(db: Session) -> Contact:
    contact = Contact(first_name="Ali", phone_number="09120000001")
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return contact


def test_defaults_are_set_by_database(db: Session):
    contact = _add(db)
    assert contact.id == 1
    assert isinstance(contact.created_at, datetime)
    assert isinstance(contact.updated_at, datetime)


def test_ids_autoincrement(db: Session):
    assert _add(db).id == 1
    assert _add(db).id == 2


def test_updated_at_changes_on_update(db: Session):
    contact = _add(db)
    db.execute(text("UPDATE contacts SET updated_at = '2000-01-01 00:00:00'"))
    db.commit()
    db.refresh(contact)
    assert contact.updated_at.year == 2000

    contact.first_name = "Sara"
    db.commit()
    db.refresh(contact)
    assert contact.updated_at.year > 2000


def test_created_at_unchanged_on_update(db: Session):
    contact = _add(db)
    db.execute(text("UPDATE contacts SET created_at = '2000-01-01 00:00:00'"))
    db.commit()
    db.refresh(contact)
    contact.first_name = "Sara"
    db.commit()
    db.refresh(contact)
    assert contact.created_at.year == 2000


def test_repeated_names_and_phones_allowed(db: Session):
    _add(db)
    _add(db)
    assert db.query(Contact).count() == 2
