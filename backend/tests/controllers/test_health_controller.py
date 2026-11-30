from fastapi.testclient import TestClient


def test_get_health_returns_ok(client: TestClient):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}


def test_health_response_shape(client: TestClient):
    response = client.get("/api/health")
    assert set(response.json()) == {"status", "database"}
    assert response.headers["content-type"] == "application/json"


def test_health_is_repeatable(client: TestClient):
    assert client.get("/api/health").json() == client.get("/api/health").json()


def test_health_rejects_post(client: TestClient):
    assert client.post("/api/health").status_code == 405


def test_health_unaffected_by_contacts(client: TestClient):
    client.post("/api/contacts", json={"first_name": "Ali", "phone_number": "09120000001"})
    assert client.get("/api/health").json() == {"status": "ok", "database": "ok"}


def test_health_reports_unavailable_database(client: TestClient, db):
    from unittest.mock import patch

    from sqlalchemy.exc import OperationalError

    with patch.object(db, "execute", side_effect=OperationalError("SELECT 1", {}, Exception("x"))):
        response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "unavailable"}
