import os

# Must be set before the app is imported.
os.environ["DATABASE_URL"] = "sqlite:///./test_stitchcraft.db"
os.environ["AI_PROVIDER"] = "mock"
os.environ["JWT_SECRET"] = "test-secret-that-is-long-enough-for-hs256"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

import app.models  # noqa: E402,F401
from app.api.deps import generate_limiter  # noqa: E402
from app.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import seed  # noqa: E402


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
    client.post("/auth/register", json={"email": email, "password": password})
    r = client.post("/auth/login", data={"username": email, "password": password})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture
def auth(client):
    return make_headers(client)


@pytest.fixture
def project_id(client, auth):
    return client.post("/projects", json={"title": "Ball"}, headers=auth).json()["id"]
