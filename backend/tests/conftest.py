
import os
import uuid

# Set test configuration before importing any application modules.
os.environ["DATABASE_URL"] = "sqlite:///./test_stitchcraft.db"
os.environ["AI_PROVIDER"] = "mock"
os.environ["JWT_SECRET"] = "test-secret-that-is-long-enough-for-hs256"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import event  # noqa: E402

import app.models  # noqa: E402,F401
from app.api.deps import generate_limiter  # noqa: E402
from app.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import seed  # noqa: E402


# Safety guard: never allow tests to run against PostgreSQL/Supabase.
if engine.dialect.name != "sqlite":
    raise RuntimeError(
        "Tests must use SQLite. Refusing to run against a non-SQLite database."
    )


# Register a SQLite-compatible UUID function for tests.
@event.listens_for(engine, "connect")
def register_sqlite_functions(dbapi_connection, connection_record):
    dbapi_connection.create_function(
        "gen_random_uuid",
        0,
        lambda: uuid.uuid4().hex,
    )


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    generate_limiter.clear()
    seed()
    yield


@pytest.fixture
def client():
    return TestClient(app)


def make_headers(client, email="a@example.com", password="password123"):
    response = client.post(
        "/auth/register",
        json={
            "username": email.split("@")[0],
            "email": email,
            "password": password,
        },
    )
    assert response.status_code == 201, response.text

    response = client.post(
        "/auth/login",
        data={"username": email, "password": password},
    )
    assert response.status_code == 200, response.text

    return {
        "Authorization": f"Bearer {response.json()['access_token']}"
    }


@pytest.fixture
def auth(client):
    return make_headers(client)


@pytest.fixture
def project_id(client, auth):
    response = client.post(
        "/projects",
        json={"project_name": "Ball"},
        headers=auth,
    )
    assert response.status_code == 201, response.text
    return response.json()["id"]
