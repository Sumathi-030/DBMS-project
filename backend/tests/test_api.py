from tests.conftest import make_headers


def test_register_login_me(client, auth):
    r = client.get("/auth/me", headers=auth)
    assert r.status_code == 200 and r.json()["email"] == "a@example.com"


def test_duplicate_email_rejected(client, auth):
    r = client.post("/auth/register", json={"email": "A@example.com", "password": "password123"})
    assert r.status_code == 409


def test_wrong_password_rejected(client, auth):
    r = client.post("/auth/login", data={"username": "a@example.com", "password": "nope-nope"})
    assert r.status_code == 401


def test_endpoints_require_token(client):
    assert client.get("/projects").status_code == 401


def test_project_crud(client, auth):
    pid = client.post("/projects", json={"title": "Bear"}, headers=auth).json()["id"]
    assert client.put(f"/projects/{pid}", json={"title": "Big bear"}, headers=auth).json()["title"] == "Big bear"
    assert len(client.get("/projects", headers=auth).json()) == 1
    assert client.delete(f"/projects/{pid}", headers=auth).status_code == 204
    assert client.get(f"/projects/{pid}", headers=auth).status_code == 404


def test_generate_validate_estimate(client, auth, project_id):
    yarn_id = client.get("/yarns", headers=auth).json()[0]["id"]
    r = client.post(
        f"/projects/{project_id}/patterns/generate",
        json={"description": "small ball", "yarn_type_id": yarn_id},
        headers=auth,
    )
    assert r.status_code == 201
    body = r.json()
    assert body["issues"] == [] and len(body["pattern"]["rounds"]) == 9
    assert body["pattern"]["total_stitches"] == 144
    pid = body["pattern"]["id"]

    assert client.post(f"/patterns/{pid}/validate", headers=auth).json()["valid"] is True
    est = client.get(f"/patterns/{pid}/estimate", headers=auth).json()
    assert est["total_stitches"] == 144 and est["skeins_needed"] >= 1


def test_versions_increment(client, auth, project_id):
    for _ in range(2):
        client.post(f"/projects/{project_id}/patterns/generate", json={"description": "ball"}, headers=auth)
    versions = [p["version"] for p in client.get(f"/projects/{project_id}", headers=auth).json()["patterns"]]
    assert versions == [1, 2]


def test_users_cannot_see_each_others_data(client, auth, project_id):
    pid = client.post(
        f"/projects/{project_id}/patterns/generate", json={"description": "ball"}, headers=auth
    ).json()["pattern"]["id"]
    other = make_headers(client, "b@example.com")
    assert client.get(f"/projects/{project_id}", headers=other).status_code == 404
    assert client.get(f"/patterns/{pid}", headers=other).status_code == 404
    assert client.post(f"/projects/{project_id}/patterns/generate", json={"description": "x y z"}, headers=other).status_code == 404


def test_generate_is_rate_limited(client, auth, project_id):
    from app.api.deps import generate_limiter

    generate_limiter.limit = 2
    codes = [
        client.post(f"/projects/{project_id}/patterns/generate", json={"description": "ball"}, headers=auth).status_code
        for _ in range(3)
    ]
    generate_limiter.limit = 10
    assert codes == [201, 201, 429]


def test_deleting_project_removes_patterns(client, auth, project_id):
    pid = client.post(
        f"/projects/{project_id}/patterns/generate", json={"description": "ball"}, headers=auth
    ).json()["pattern"]["id"]
    client.delete(f"/projects/{project_id}", headers=auth)
    assert client.get(f"/patterns/{pid}", headers=auth).status_code == 404


def test_save_and_unsave_tutorial(client, auth):
    tid = client.get("/tutorials", headers=auth).json()[0]["id"]
    assert client.post(f"/tutorials/{tid}/save", headers=auth).status_code == 204
    assert client.post(f"/tutorials/{tid}/save", headers=auth).status_code == 204  # idempotent
    saved = client.get("/tutorials?saved_only=true", headers=auth).json()
    assert [t["id"] for t in saved] == [tid] and saved[0]["is_saved"] is True
    client.delete(f"/tutorials/{tid}/save", headers=auth)
    assert client.get("/tutorials?saved_only=true", headers=auth).json() == []
