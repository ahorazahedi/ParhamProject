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
