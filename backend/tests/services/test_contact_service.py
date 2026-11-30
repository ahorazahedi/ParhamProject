import pytest
from sqlalchemy.orm import Session

from app.core.errors import NotFoundError
from app.services import contact_service
from app.views.contact import ContactCreate, ContactUpdate


def _make(db: Session, name: str = "Ali", phone: str = "09120000001"):
    return contact_service.create_contact(db, ContactCreate(first_name=name, phone_number=phone))


def test_create_contact(db: Session):
    contact = _make(db)
    assert contact.id is not None
    assert contact.first_name == "Ali"
    assert contact.created_at is not None


def test_get_contact(db: Session):
    created = _make(db)
    assert contact_service.get_contact(db, created.id).id == created.id


def test_get_missing_raises(db: Session):
    with pytest.raises(NotFoundError):
        contact_service.get_contact(db, 999)


def test_update_contact(db: Session):
    created = _make(db)
    updated = contact_service.update_contact(
        db, created.id, ContactUpdate(first_name="Sara", phone_number="+989121111111")
    )
    assert updated.first_name == "Sara"
    assert updated.phone_number == "+989121111111"


def test_update_missing_raises(db: Session):
    with pytest.raises(NotFoundError):
        contact_service.update_contact(
            db, 999, ContactUpdate(first_name="x", phone_number="1234567")
        )


def test_delete_contact(db: Session):
    created = _make(db)
    contact_service.delete_contact(db, created.id)
    with pytest.raises(NotFoundError):
        contact_service.get_contact(db, created.id)


def test_delete_missing_raises(db: Session):
    with pytest.raises(NotFoundError):
        contact_service.delete_contact(db, 999)


def test_list_paging(db: Session):
    for i in range(5):
        _make(db, f"Name{i}", f"0912000000{i}")
    items, total = contact_service.list_contacts(db, None, 1, 2)
    assert total == 5
    assert [c.first_name for c in items] == ["Name4", "Name3"]
    items, _ = contact_service.list_contacts(db, None, 3, 2)
    assert [c.first_name for c in items] == ["Name0"]


def test_list_search_by_name(db: Session):
    _make(db, "Alice", "09120000001")
    _make(db, "Bob", "09120000002")
    items, total = contact_service.list_contacts(db, "ali", 1, 10)
    assert total == 1
    assert items[0].first_name == "Alice"


def test_list_search_by_phone(db: Session):
    _make(db, "Alice", "09120000001")
    _make(db, "Bob", "09350000002")
    items, total = contact_service.list_contacts(db, "0935", 1, 10)
    assert total == 1
    assert items[0].first_name == "Bob"


def test_list_search_no_match(db: Session):
    _make(db)
    items, total = contact_service.list_contacts(db, "zzz", 1, 10)
    assert items == []
    assert total == 0
