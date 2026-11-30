import pytest
from fastapi.testclient import TestClient

URL = "/api/contacts"


def _create(client: TestClient, name: str = "Ali", phone: str = "09120000001") -> dict:
    response = client.post(URL, json={"first_name": name, "phone_number": phone})
    assert response.status_code == 201
    return response.json()


def test_create_returns_201(client: TestClient):
    body = _create(client)
    assert body["first_name"] == "Ali"
    assert body["phone_number"] == "09120000001"
    assert {"id", "created_at", "updated_at"} <= body.keys()


def test_create_trims_values(client: TestClient):
    body = _create(client, "  Ali  ", " 09120000001 ")
    assert body["first_name"] == "Ali"
    assert body["phone_number"] == "09120000001"


def test_get_contact(client: TestClient):
    created = _create(client)
    response = client.get(f"{URL}/{created['id']}")
    assert response.status_code == 200
    assert response.json()["id"] == created["id"]


def test_list_contacts(client: TestClient):
    _create(client, "Alice", "09120000001")
    _create(client, "Bob", "09350000002")
    response = client.get(URL, params={"page_size": 1})
    body = response.json()
    assert response.status_code == 200
    assert body["total"] == 2
    assert body["page"] == 1
    assert body["page_size"] == 1
    assert [c["first_name"] for c in body["items"]] == ["Bob"]


def test_list_search(client: TestClient):
    _create(client, "Alice", "09120000001")
    _create(client, "Bob", "09350000002")
    body = client.get(URL, params={"search": " ali "}).json()
    assert body["total"] == 1
    assert body["items"][0]["first_name"] == "Alice"


def test_update_contact(client: TestClient):
    created = _create(client)
    response = client.put(
        f"{URL}/{created['id']}",
        json={"first_name": "Sara", "phone_number": "+989121111111"},
    )
    assert response.status_code == 200
    assert response.json()["first_name"] == "Sara"
    assert response.json()["phone_number"] == "+989121111111"


def test_delete_contact(client: TestClient):
    created = _create(client)
    response = client.delete(f"{URL}/{created['id']}")
    assert response.status_code == 204
    assert client.get(f"{URL}/{created['id']}").status_code == 404


def test_missing_returns_404(client: TestClient):
    payload = {"first_name": "Ali", "phone_number": "09120000001"}
    assert client.get(f"{URL}/999").status_code == 404
    assert client.get(f"{URL}/999").json() == {"detail": "Contact not found"}
    assert client.put(f"{URL}/999", json=payload).status_code == 404
    assert client.delete(f"{URL}/999").status_code == 404


@pytest.mark.parametrize(
    "payload",
    [
        {"first_name": "", "phone_number": "09120000001"},
        {"first_name": "   ", "phone_number": "09120000001"},
        {"first_name": "Ali", "phone_number": "abc"},
        {"first_name": "Ali", "phone_number": "123"},
        {"first_name": "x" * 101, "phone_number": "09120000001"},
    ],
)
def test_create_invalid_returns_422(client: TestClient, payload: dict):
    assert client.post(URL, json=payload).status_code == 422


def test_update_invalid_returns_422(client: TestClient):
    created = _create(client)
    response = client.put(
        f"{URL}/{created['id']}", json={"first_name": "", "phone_number": "09120000001"}
    )
    assert response.status_code == 422


@pytest.mark.parametrize("params", [{"page": 0}, {"page_size": 0}, {"page_size": 101}])
def test_list_bad_params_return_422(client: TestClient, params: dict):
    assert client.get(URL, params=params).status_code == 422


# --- extra edge cases -------------------------------------------------------

PAYLOAD = {"first_name": "Ali", "phone_number": "09120000001"}


def test_create_response_shape(client: TestClient):
    body = _create(client)
    assert set(body) == {"id", "first_name", "phone_number", "created_at", "updated_at"}
    assert isinstance(body["id"], int)


def test_create_ignores_client_supplied_id(client: TestClient):
    response = client.post(URL, json={**PAYLOAD, "id": 999})
    assert response.status_code == 201
    assert response.json()["id"] != 999


def test_404_body_shape_all_methods(client: TestClient):
    for response in (
        client.get(f"{URL}/42"),
        client.put(f"{URL}/42", json=PAYLOAD),
        client.delete(f"{URL}/42"),
    ):
        assert response.status_code == 404
        assert response.json() == {"detail": "Contact not found"}


def test_404_after_delete_for_put_and_get(client: TestClient):
    created = _create(client)
    client.delete(f"{URL}/{created['id']}")
    assert client.put(f"{URL}/{created['id']}", json=PAYLOAD).status_code == 404
    assert client.get(f"{URL}/{created['id']}").status_code == 404


def test_delete_returns_empty_body(client: TestClient):
    created = _create(client)
    response = client.delete(f"{URL}/{created['id']}")
    assert response.status_code == 204
    assert response.content == b""


def test_delete_twice_second_is_404(client: TestClient):
    created = _create(client)
    assert client.delete(f"{URL}/{created['id']}").status_code == 204
    assert client.delete(f"{URL}/{created['id']}").status_code == 404


@pytest.mark.parametrize("bad_id", ["abc", "1.5", "-", "null"])
def test_invalid_id_type_returns_422(client: TestClient, bad_id: str):
    for response in (
        client.get(f"{URL}/{bad_id}"),
        client.put(f"{URL}/{bad_id}", json=PAYLOAD),
        client.delete(f"{URL}/{bad_id}"),
    ):
        assert response.status_code == 422
        err = response.json()["detail"][0]
        assert err["loc"] == ["path", "contact_id"]


def test_negative_and_zero_id_are_404(client: TestClient):
    assert client.get(f"{URL}/0").status_code == 404
    assert client.get(f"{URL}/-1").status_code == 404


def test_422_shape_for_body_errors(client: TestClient):
    response = client.post(URL, json={"first_name": "", "phone_number": "abc"})
    assert response.status_code == 422
    errors = response.json()["detail"]
    assert {tuple(e["loc"]) for e in errors} == {
        ("body", "first_name"),
        ("body", "phone_number"),
    }
    assert all({"type", "loc", "msg"} <= e.keys() for e in errors)


def test_422_missing_fields(client: TestClient):
    response = client.post(URL, json={})
    assert response.status_code == 422
    assert {e["type"] for e in response.json()["detail"]} == {"missing"}


def test_422_empty_and_malformed_body(client: TestClient):
    assert client.post(URL).status_code == 422
    assert (
        client.post(
            URL, content="{not json", headers={"content-type": "application/json"}
        ).status_code
        == 422
    )


def test_422_non_string_phone(client: TestClient):
    assert client.post(URL, json={**PAYLOAD, "phone_number": 9120000001}).status_code == 422


@pytest.mark.parametrize(
    ("name", "phone", "ok"),
    [
        ("x" * 100, "1" * 7, True),
        ("x" * 101, "1" * 7, False),
        ("Ali", "1" * 6, False),
        ("Ali", "1" * 15, True),
        ("Ali", "1" * 16, False),
        ("Ali", "+" + "1" * 15, True),
        ("Ali", "+" + "1" * 16, False),
        ("Ali", "0912 000 0001", False),
        ("Ali", "0912-000-0001", False),
        ("Ali", "12345ab", False),
    ],
)
def test_create_boundaries(client: TestClient, name: str, phone: str, ok: bool):
    response = client.post(URL, json={"first_name": name, "phone_number": phone})
    assert response.status_code == (201 if ok else 422)


def test_invalid_update_does_not_modify(client: TestClient):
    created = _create(client)
    client.put(f"{URL}/{created['id']}", json={"first_name": "", "phone_number": "1"})
    assert client.get(f"{URL}/{created['id']}").json()["first_name"] == "Ali"


def test_update_trims_and_preserves_id(client: TestClient):
    created = _create(client)
    body = client.put(
        f"{URL}/{created['id']}", json={"first_name": " Sara ", "phone_number": " 1234567 "}
    ).json()
    assert body["id"] == created["id"]
    assert body["first_name"] == "Sara"
    assert body["phone_number"] == "1234567"
    assert body["created_at"] == created["created_at"]


def test_list_empty(client: TestClient):
    assert client.get(URL).json() == {"items": [], "total": 0, "page": 1, "page_size": 10}


def test_list_defaults_to_page_size_10(client: TestClient):
    for i in range(12):
        _create(client, f"N{i}", f"111111{i:02d}")
    body = client.get(URL).json()
    assert len(body["items"]) == 10
    assert body["total"] == 12
    assert client.get(URL, params={"page": 2}).json()["items"][0]["first_name"] == "N1"


def test_list_newest_first(client: TestClient):
    for n in ("a", "b", "c"):
        _create(client, n)
    assert [c["first_name"] for c in client.get(URL).json()["items"]] == ["c", "b", "a"]


def test_list_page_beyond_last(client: TestClient):
    _create(client)
    body = client.get(URL, params={"page": 9}).json()
    assert body["items"] == []
    assert body["total"] == 1
    assert body["page"] == 9


@pytest.mark.parametrize("size", [1, 100])
def test_list_page_size_bounds_ok(client: TestClient, size: int):
    assert client.get(URL, params={"page_size": size}).status_code == 200


@pytest.mark.parametrize(
    "params", [{"page": -1}, {"page": "x"}, {"page_size": "x"}, {"page_size": -5}]
)
def test_list_more_bad_params(client: TestClient, params: dict):
    response = client.get(URL, params=params)
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"][0] == "query"


def test_list_search_and_paging_combined(client: TestClient):
    for i in range(5):
        _create(client, f"Ali{i}", f"111111{i}1")
    _create(client, "Bob", "9999999")
    page1 = client.get(URL, params={"search": "ali", "page": 1, "page_size": 2}).json()
    page3 = client.get(URL, params={"search": "ali", "page": 3, "page_size": 2}).json()
    page4 = client.get(URL, params={"search": "ali", "page": 4, "page_size": 2}).json()
    assert page1["total"] == page3["total"] == page4["total"] == 5
    assert [c["first_name"] for c in page1["items"]] == ["Ali4", "Ali3"]
    assert [c["first_name"] for c in page3["items"]] == ["Ali0"]
    assert page4["items"] == []


def test_list_search_by_phone_and_plus(client: TestClient):
    _create(client, "A", "+989121111111")
    _create(client, "B", "09121111111")
    body = client.get(URL, params={"search": "+98"}).json()
    assert [c["first_name"] for c in body["items"]] == ["A"]


def test_list_search_no_match(client: TestClient):
    _create(client)
    body = client.get(URL, params={"search": "zzz"}).json()
    assert body["items"] == []
    assert body["total"] == 0


def test_list_search_blank_returns_all(client: TestClient):
    _create(client)
    assert client.get(URL, params={"search": "   "}).json()["total"] == 1


@pytest.mark.xfail(reason="BUG: '%' in search is not escaped and matches all contacts", strict=True)
def test_list_search_percent_is_literal(client: TestClient):
    _create(client, "Alice")
    assert client.get(URL, params={"search": "%"}).json()["total"] == 0


def test_delete_then_relist(client: TestClient):
    a = _create(client, "A")
    _create(client, "B")
    client.delete(f"{URL}/{a['id']}")
    body = client.get(URL).json()
    assert body["total"] == 1
    assert body["items"][0]["first_name"] == "B"


def test_trailing_slash_redirects_or_works(client: TestClient):
    response = client.get(URL + "/")
    assert response.status_code == 200


def test_method_not_allowed(client: TestClient):
    assert client.patch(f"{URL}/1", json=PAYLOAD).status_code == 405
    assert client.put(URL, json=PAYLOAD).status_code == 405
    assert client.delete(URL).status_code == 405


def test_unknown_route_404(client: TestClient):
    assert client.get("/api/nope").status_code == 404
    assert client.get("/contacts").status_code == 404
