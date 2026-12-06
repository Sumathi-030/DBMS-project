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


# ---- project yarn + status, and the response fields the frontend reads ----

def _yarns(client, auth):
    return {y["name"]: y["id"] for y in client.get("/yarns", headers=auth).json()}


def test_project_keeps_yarn_and_status(client, auth):
    yarn_id = client.get("/yarns", headers=auth).json()[0]["id"]
    r = client.post("/projects", json={"title": "Ball", "yarn_type_id": yarn_id}, headers=auth)
    assert r.status_code == 201
    body = r.json()
    assert body["yarn_type_id"] == yarn_id and body["status"] == "draft" and body["pattern_count"] == 0

    r = client.put(f"/projects/{body['id']}", json={"status": "in_progress"}, headers=auth)
    assert r.json()["status"] == "in_progress" and r.json()["yarn_type_id"] == yarn_id  # untouched fields stay

    assert client.put(f"/projects/{body['id']}", json={"status": "finished"}, headers=auth).status_code == 422
    assert client.put(f"/projects/{body['id']}", json={"title": None}, headers=auth).status_code == 422


def test_project_rejects_unknown_yarn(client, auth):
    assert client.post("/projects", json={"title": "Ball", "yarn_type_id": 9999}, headers=auth).status_code == 404
    pid = client.post("/projects", json={"title": "Ball"}, headers=auth).json()["id"]
    assert client.put(f"/projects/{pid}", json={"yarn_type_id": 9999}, headers=auth).status_code == 404


def test_project_list_shows_pattern_count(client, auth, project_id):
    client.post(f"/projects/{project_id}/patterns/generate", json={"description": "ball"}, headers=auth)
    client.post(f"/projects/{project_id}/patterns/generate", json={"description": "ball"}, headers=auth)
    empty = client.post("/projects", json={"title": "Empty"}, headers=auth).json()["id"]
    counts = {p["id"]: p["pattern_count"] for p in client.get("/projects", headers=auth).json()}
    assert counts == {project_id: 2, empty: 0}


def test_generate_uses_the_projects_yarn_when_none_is_sent(client, auth):
    yarn_id = client.get("/yarns", headers=auth).json()[0]["id"]
    pid = client.post("/projects", json={"title": "Ball", "yarn_type_id": yarn_id}, headers=auth).json()["id"]
    body = client.post(f"/projects/{pid}/patterns/generate", json={"description": "ball"}, headers=auth).json()
    assert body["pattern"]["yarn_type_id"] == yarn_id
    assert body["estimate"]["skeins_needed"] >= 1 and body["estimate"]["total_cost"] > 0


def test_estimate_follows_the_projects_current_yarn(client, auth):
    yarns = client.get("/yarns", headers=auth).json()
    cheap, dear = yarns[0], max(yarns, key=lambda y: y["price"])
    pid = client.post("/projects", json={"title": "Ball", "yarn_type_id": cheap["id"]}, headers=auth).json()["id"]
    pat = client.post(f"/projects/{pid}/patterns/generate", json={"description": "ball"}, headers=auth).json()["pattern"]
    before = client.get(f"/patterns/{pat['id']}/estimate", headers=auth).json()["total_cost"]
    client.put(f"/projects/{pid}", json={"yarn_type_id": dear["id"]}, headers=auth)
    after = client.get(f"/patterns/{pat['id']}/estimate", headers=auth).json()["total_cost"]
    assert after > before
    # an explicit ?yarn_type_id= still wins
    again = client.get(f"/patterns/{pat['id']}/estimate?yarn_type_id={cheap['id']}", headers=auth).json()["total_cost"]
    assert again == before


def test_is_valid_flag_and_issue_numbers(client, auth, project_id):
    from app.database import SessionLocal
    from app.models import PatternRound

    pat = client.post(
        f"/projects/{project_id}/patterns/generate", json={"description": "ball"}, headers=auth
    ).json()["pattern"]
    assert pat["is_valid"] is True
    assert client.get(f"/projects/{project_id}", headers=auth).json()["patterns"][0]["is_valid"] is True

    with SessionLocal() as db:  # simulate a pattern whose claimed count is wrong
        row = db.query(PatternRound).filter_by(pattern_id=pat["id"], round_number=2).one()
        row.expected_total = 13
        db.commit()

    assert client.get(f"/patterns/{pat['id']}", headers=auth).json()["is_valid"] is False
    result = client.post(f"/patterns/{pat['id']}/validate", headers=auth).json()
    assert result["valid"] is False and result["total_stitches"] == 144
    issue = result["issues"][0]
    assert (issue["round"], issue["code"], issue["stated"], issue["computed"]) == (2, "total_mismatch", 13, 12)


def test_cors_allows_both_vite_origins(client):
    for origin in ("http://localhost:5173", "http://127.0.0.1:5173"):
        r = client.options(
            "/projects",
            headers={"Origin": origin, "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "authorization"},
        )
        assert r.status_code == 200 and r.headers["access-control-allow-origin"] == origin
