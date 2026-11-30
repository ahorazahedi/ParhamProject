import pytest
from pydantic import ValidationError

from app.views.contact import ContactCreate, ContactListResponse, ContactRead, ContactUpdate

PHONE = "09120000001"


@pytest.mark.parametrize("model", [ContactCreate, ContactUpdate])
class TestValidation:
    def test_trims_name_and_phone(self, model):
        c = model(first_name="  Ali \t", phone_number=f"\n {PHONE}  ")
        assert c.first_name == "Ali"
        assert c.phone_number == PHONE

    def test_keeps_inner_spaces_in_name(self, model):
        assert model(first_name="Ali Reza", phone_number=PHONE).first_name == "Ali Reza"

    @pytest.mark.parametrize("name", ["", " ", "\t\n"])
    def test_blank_name_rejected(self, model, name):
        with pytest.raises(ValidationError):
            model(first_name=name, phone_number=PHONE)

    def test_name_length_boundary(self, model):
        assert len(model(first_name="x" * 100, phone_number=PHONE).first_name) == 100
        with pytest.raises(ValidationError):
            model(first_name="x" * 101, phone_number=PHONE)

    def test_name_length_checked_after_trim(self, model):
        assert len(model(first_name=" " + "x" * 100 + " ", phone_number=PHONE).first_name) == 100

    def test_name_single_char_ok(self, model):
        assert model(first_name="A", phone_number=PHONE).first_name == "A"

    @pytest.mark.parametrize("phone", ["1" * 7, "1" * 15, "+" + "1" * 7, "+" + "1" * 15])
    def test_valid_phones(self, model, phone):
        assert model(first_name="Ali", phone_number=phone).phone_number == phone

    @pytest.mark.parametrize(
        "phone",
        [
            "1" * 6,
            "1" * 16,
            "+" + "1" * 6,
            "+" + "1" * 16,
            "",
            "+",
            "abc1234567",
            "12345a7",
            "123 456 789",
            "123-456-789",
            "++1234567",
            "1234567+",
            "+1234567.",
            "(123)4567890",
        ],
    )
    def test_invalid_phones(self, model, phone):
        with pytest.raises(ValidationError):
            model(first_name="Ali", phone_number=phone)

    def test_missing_fields(self, model):
        with pytest.raises(ValidationError):
            model(first_name="Ali")
        with pytest.raises(ValidationError):
            model(phone_number=PHONE)

    def test_non_string_rejected(self, model):
        with pytest.raises(ValidationError):
            model(first_name="Ali", phone_number=9120000001)
        with pytest.raises(ValidationError):
            model(first_name=None, phone_number=PHONE)

    def test_unicode_name_ok(self, model):
        assert model(first_name="پارسا", phone_number=PHONE).first_name == "پارسا"

    def test_error_locations(self, model):
        with pytest.raises(ValidationError) as exc:
            model(first_name="", phone_number="x")
        assert {e["loc"] for e in exc.value.errors()} == {("first_name",), ("phone_number",)}


def test_read_from_attributes_and_serialization():
    from datetime import datetime

    class Obj:
        id = 1
        first_name = "Ali"
        phone_number = PHONE
        created_at = datetime(2026, 1, 1)
        updated_at = datetime(2026, 1, 2)

    read = ContactRead.model_validate(Obj())
    assert read.model_dump(mode="json") == {
        "id": 1,
        "first_name": "Ali",
        "phone_number": PHONE,
        "created_at": "2026-01-01T00:00:00",
        "updated_at": "2026-01-02T00:00:00",
    }


def test_list_response_empty():
    r = ContactListResponse(items=[], total=0, page=1, page_size=10)
    assert r.model_dump() == {"items": [], "total": 0, "page": 1, "page_size": 10}


def test_non_ascii_digits_currently_accepted():
    # Documents current behavior: pattern `\d` matches Persian/Arabic-Indic digits.
    # If ASCII-only phones are wanted, change the view pattern and flip this test.
    c = ContactCreate(first_name="Ali", phone_number="۰۹۱۲۰۰۰۰۰۰۱")
    assert c.phone_number == "۰۹۱۲۰۰۰۰۰۰۱"
