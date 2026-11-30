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


# --- extra edge cases -------------------------------------------------------


def _names(items) -> list[str]:
    return [c.first_name for c in items]


def test_create_assigns_increasing_ids(db: Session):
    assert _make(db, "A").id < _make(db, "B").id


def test_update_keeps_id_and_created_at(db: Session):
    created = _make(db)
    created_at, cid = created.created_at, created.id
    updated = contact_service.update_contact(
        db, cid, ContactUpdate(first_name="Sara", phone_number="1234567")
    )
    assert updated.id == cid
    assert updated.created_at == created_at


def test_update_does_not_touch_other_contacts(db: Session):
    a = _make(db, "A", "1111111")
    b = _make(db, "B", "2222222")
    contact_service.update_contact(db, a.id, ContactUpdate(first_name="Z", phone_number="3333333"))
    assert contact_service.get_contact(db, b.id).first_name == "B"


def test_list_empty(db: Session):
    assert contact_service.list_contacts(db, None, 1, 10) == ([], 0)


def test_list_newest_first(db: Session):
    for n in ["first", "second", "third"]:
        _make(db, n)
    items, _ = contact_service.list_contacts(db, None, 1, 10)
    assert _names(items) == ["third", "second", "first"]


def test_list_page_beyond_last_is_empty_but_total_kept(db: Session):
    for i in range(3):
        _make(db, f"N{i}", f"111111{i}1")
    items, total = contact_service.list_contacts(db, None, 5, 2)
    assert items == []
    assert total == 3


def test_list_exact_page_boundary(db: Session):
    for i in range(4):
        _make(db, f"N{i}", f"111111{i}1")
    page2, total = contact_service.list_contacts(db, None, 2, 2)
    assert total == 4
    assert _names(page2) == ["N1", "N0"]
    page3, _ = contact_service.list_contacts(db, None, 3, 2)
    assert page3 == []


def test_list_page_size_larger_than_total(db: Session):
    _make(db, "A")
    items, total = contact_service.list_contacts(db, None, 1, 100)
    assert (len(items), total) == (1, 1)


def test_list_pages_do_not_overlap(db: Session):
    for i in range(7):
        _make(db, f"N{i}", f"111111{i}1")
    seen = []
    for page in (1, 2, 3, 4):
        items, _ = contact_service.list_contacts(db, None, page, 2)
        seen += [c.id for c in items]
    assert len(seen) == len(set(seen)) == 7


@pytest.mark.parametrize("term", ["ALICE", "alice", "AlIcE", "ali", "ICE"])
def test_search_case_insensitive_substring(db: Session, term: str):
    _make(db, "Alice", "09120000001")
    _make(db, "Bob", "09120000002")
    items, total = contact_service.list_contacts(db, term, 1, 10)
    assert total == 1
    assert _names(items) == ["Alice"]


def test_search_matches_name_or_phone(db: Session):
    _make(db, "Alice", "09120000001")
    _make(db, "9120", "05550000002")
    items, total = contact_service.list_contacts(db, "9120", 1, 10)
    assert total == 2
    assert _names(items) == ["9120", "Alice"]


@pytest.mark.parametrize("term", [None, "", "   ", "\t"])
def test_search_blank_returns_all(db: Session, term):
    _make(db, "A")
    _make(db, "B")
    assert contact_service.list_contacts(db, term, 1, 10)[1] == 2


def test_search_term_is_trimmed(db: Session):
    _make(db, "Alice")
    assert contact_service.list_contacts(db, "  alice  ", 1, 10)[1] == 1


def test_search_total_ignores_paging(db: Session):
    for i in range(5):
        _make(db, f"Ali{i}", f"111111{i}1")
    _make(db, "Bob", "9999999")
    items, total = contact_service.list_contacts(db, "ali", 1, 2)
    assert total == 5
    assert len(items) == 2


def test_search_with_paging_beyond_last_page(db: Session):
    for i in range(3):
        _make(db, f"Ali{i}", f"111111{i}1")
    items, total = contact_service.list_contacts(db, "ali", 3, 2)
    assert items == []
    assert total == 3


def test_search_plus_prefix_phone(db: Session):
    _make(db, "A", "+989121111111")
    _make(db, "B", "09121111111")
    items, total = contact_service.list_contacts(db, "+98", 1, 10)
    assert (total, _names(items)) == (1, ["A"])


def test_search_sql_injection_is_literal(db: Session):
    _make(db, "Alice")
    items, total = contact_service.list_contacts(db, "'; DROP TABLE contacts; --", 1, 10)
    assert (items, total) == ([], 0)
    assert contact_service.list_contacts(db, None, 1, 10)[1] == 1


@pytest.mark.xfail(
    reason="BUG: search does not escape LIKE wildcards; '%' matches every contact",
    strict=True,
)
def test_search_percent_is_literal(db: Session):
    _make(db, "Alice")
    _make(db, "100%", "1234567")
    items, total = contact_service.list_contacts(db, "%", 1, 10)
    assert (total, _names(items)) == (1, ["100%"])


@pytest.mark.xfail(
    reason="BUG: search does not escape LIKE wildcards; '_' matches any single char",
    strict=True,
)
def test_search_underscore_is_literal(db: Session):
    _make(db, "Alice")
    _make(db, "a_b", "1234567")
    items, total = contact_service.list_contacts(db, "_", 1, 10)
    assert (total, _names(items)) == (1, ["a_b"])


def test_delete_then_list(db: Session):
    a, b, c = _make(db, "A"), _make(db, "B"), _make(db, "C")
    contact_service.delete_contact(db, b.id)
    items, total = contact_service.list_contacts(db, None, 1, 10)
    assert total == 2
    assert _names(items) == ["C", "A"]
    assert {a.id, c.id} == {i.id for i in items}


def test_delete_twice_raises(db: Session):
    created = _make(db)
    contact_service.delete_contact(db, created.id)
    with pytest.raises(NotFoundError):
        contact_service.delete_contact(db, created.id)


def test_delete_all_leaves_empty_list(db: Session):
    ids = [_make(db, f"N{i}").id for i in range(3)]
    for i in ids:
        contact_service.delete_contact(db, i)
    assert contact_service.list_contacts(db, None, 1, 10) == ([], 0)


def test_ids_not_reused_ordering_after_delete(db: Session):
    _make(db, "A")
    b = _make(db, "B")
    contact_service.delete_contact(db, b.id)
    c = _make(db, "C")
    items, _ = contact_service.list_contacts(db, None, 1, 10)
    assert items[0].id == c.id


def test_not_found_message(db: Session):
    with pytest.raises(NotFoundError, match="Contact not found") as exc:
        contact_service.get_contact(db, 1)
    assert exc.value.message == "Contact not found"
