
from uuid import UUID

from tests.conftest import make_headers


def test_register_login_me(client, auth):
    response = client.get("/auth/me", headers=auth)

    assert response.status_code == 200
    assert response.json()["email"] == "a@example.com"


def test_duplicate_email_rejected(client, auth):
    response = client.post(
        "/auth/register",
        json={
            "username": "another",
            "email": "A@example.com",
            "password": "password123",
        },
    )

    assert response.status_code == 409


def test_wrong_password_rejected(client, auth):
    response = client.post(
        "/auth/login",
        data={
            "username": "a@example.com",
            "password": "nope-nope",
        },
    )

    assert response.status_code == 401


def test_endpoints_require_token(client):
    assert client.get("/projects").status_code == 401
    assert client.get("/yarns").status_code == 401
    assert client.get("/tutorials").status_code == 401


def test_project_crud(client, auth):
    response = client.post(
        "/projects",
        json={"project_name": "Bear"},
        headers=auth,
    )

    assert response.status_code == 201
    project = response.json()
    project_id = project["id"]

    assert project["project_name"] == "Bear"
    assert project["status"] == "draft"
    assert project["pattern_count"] == 0

    response = client.get(
        f"/projects/{project_id}",
        headers=auth,
    )

    assert response.status_code == 200
    assert response.json()["patterns"] == []

    response = client.put(
        f"/projects/{project_id}",
        json={"project_name": "Big Bear"},
        headers=auth,
    )

    assert response.status_code == 200
    assert response.json()["project_name"] == "Big Bear"

    assert len(client.get("/projects", headers=auth).json()) == 1

    assert client.delete(
        f"/projects/{project_id}",
        headers=auth,
    ).status_code == 204

    assert client.get(
        f"/projects/{project_id}",
        headers=auth,
    ).status_code == 404


def test_project_rejects_invalid_status_and_null_name(client, auth, project_id):
    response = client.put(
        f"/projects/{project_id}",
        json={"status": "finished"},
        headers=auth,
    )
    assert response.status_code == 422

    response = client.put(
        f"/projects/{project_id}",
        json={"project_name": None},
        headers=auth,
    )
    assert response.status_code == 422


def test_generate_validate_estimate(client, auth, project_id):
    yarns = client.get("/yarns", headers=auth)
    assert yarns.status_code == 200
    assert len(yarns.json()) > 0

    yarn_id = yarns.json()[0]["id"]

    response = client.post(
        f"/projects/{project_id}/patterns/generate",
        json={
            "description": "small ball",
            "yarn_type_id": yarn_id,
        },
        headers=auth,
    )

    assert response.status_code == 201

    body = response.json()
    pattern = body["pattern"]

    assert body["issues"] == []
    assert len(pattern["rounds"]) == 9
    assert pattern["total_stitches"] == 144
    assert pattern["is_valid"] is False
    assert pattern["yarn_type_id"] == yarn_id

    pattern_id = pattern["id"]

    validation = client.post(
        f"/patterns/{pattern_id}/validate",
        headers=auth,
    )

    assert validation.status_code == 200
    assert validation.json()["valid"] is True
    assert validation.json()["total_stitches"] == 144

    updated_pattern = client.get(
        f"/patterns/{pattern_id}",
        headers=auth,
    )

    assert updated_pattern.json()["is_valid"] is True

    estimate = client.get(
        f"/patterns/{pattern_id}/estimate",
        headers=auth,
    )

    assert estimate.status_code == 200
    assert estimate.json()["total_stitches"] == 144
    assert estimate.json()["skeins_needed"] >= 1
    assert estimate.json()["total_cost"] > 0


def test_generation_without_yarn_returns_yardage_only(client, auth, project_id):
    response = client.post(
        f"/projects/{project_id}/patterns/generate",
        json={"description": "small ball"},
        headers=auth,
    )

    assert response.status_code == 201

    estimate = response.json()["estimate"]

    assert estimate["yards_needed"] > 0
    assert estimate["skeins_needed"] is None
    assert estimate["total_cost"] is None


def test_generation_rejects_unknown_yarn(client, auth, project_id):
    response = client.post(
        f"/projects/{project_id}/patterns/generate",
        json={
            "description": "small ball",
            "yarn_type_id": "00000000-0000-0000-0000-000000000001",
        },
        headers=auth,
    )

    assert response.status_code == 404


def test_versions_increment(client, auth, project_id):
    for _ in range(2):
        response = client.post(
            f"/projects/{project_id}/patterns/generate",
            json={"description": "ball"},
            headers=auth,
        )
        assert response.status_code == 201

    project = client.get(
        f"/projects/{project_id}",
        headers=auth,
    )

    versions = [
        pattern["version"]
        for pattern in project.json()["patterns"]
    ]

    assert versions == [1, 2]


def test_users_cannot_see_each_others_data(client, auth, project_id):
    response = client.post(
        f"/projects/{project_id}/patterns/generate",
        json={"description": "ball"},
        headers=auth,
    )

    pattern_id = response.json()["pattern"]["id"]

    other = make_headers(client, "b@example.com")

    assert client.get(
        f"/projects/{project_id}",
        headers=other,
    ).status_code == 404

    assert client.get(
        f"/patterns/{pattern_id}",
        headers=other,
    ).status_code == 404

    assert client.post(
        f"/projects/{project_id}/patterns/generate",
        json={"description": "ball"},
        headers=other,
    ).status_code == 404


def test_generate_is_rate_limited(client, auth, project_id):
    from app.api.deps import generate_limiter

    original_limit = generate_limiter.limit

    try:
        generate_limiter.limit = 2

        responses = [
            client.post(
                f"/projects/{project_id}/patterns/generate",
                json={"description": "ball"},
                headers=auth,
            ).status_code
            for _ in range(3)
        ]

        assert responses == [201, 201, 429]

    finally:
        generate_limiter.limit = original_limit


def test_deleting_project_removes_patterns(client, auth, project_id):
    response = client.post(
        f"/projects/{project_id}/patterns/generate",
        json={"description": "ball"},
        headers=auth,
    )

    pattern_id = response.json()["pattern"]["id"]

    deletion = client.delete(
        f"/projects/{project_id}",
        headers=auth,
    )

    assert deletion.status_code == 204

    assert client.get(
        f"/patterns/{pattern_id}",
        headers=auth,
    ).status_code == 404


def test_save_and_unsave_tutorial(client, auth):
    tutorials = client.get("/tutorials", headers=auth)

    assert tutorials.status_code == 200
    assert len(tutorials.json()) > 0

    tutorial_id = tutorials.json()[0]["id"]

    assert client.post(
        f"/tutorials/{tutorial_id}/save",
        headers=auth,
    ).status_code == 204

    # Saving twice must remain idempotent.
    assert client.post(
        f"/tutorials/{tutorial_id}/save",
        headers=auth,
    ).status_code == 204

    saved = client.get(
        "/tutorials?saved_only=true",
        headers=auth,
    ).json()

    assert len(saved) == 1
    assert saved[0]["id"] == tutorial_id
    assert saved[0]["is_saved"] is True

    assert client.delete(
        f"/tutorials/{tutorial_id}/save",
        headers=auth,
    ).status_code == 204

    assert client.get(
        "/tutorials?saved_only=true",
        headers=auth,
    ).json() == []


def test_project_list_shows_pattern_count(client, auth, project_id):
    for _ in range(2):
        response = client.post(
            f"/projects/{project_id}/patterns/generate",
            json={"description": "ball"},
            headers=auth,
        )
        assert response.status_code == 201

    empty_response = client.post(
        "/projects",
        json={"project_name": "Empty"},
        headers=auth,
    )

    empty_id = empty_response.json()["id"]

    projects = client.get("/projects", headers=auth).json()

    counts = {
        project["id"]: project["pattern_count"]
        for project in projects
    }

    assert counts == {
        project_id: 2,
        empty_id: 0,
    }


def test_validation_detects_incorrect_stitch_total(
    client,
    auth,
    project_id,
):
    from app.database import SessionLocal
    from app.models import Pattern

    response = client.post(
        f"/projects/{project_id}/patterns/generate",
        json={"description": "ball"},
        headers=auth,
    )

    pattern_id = response.json()["pattern"]["id"]

    with SessionLocal() as db:
        pattern = db.get(Pattern, UUID(pattern_id))

        metadata = dict(pattern.pattern_json)
        rounds = [dict(item) for item in metadata["rounds"]]

        # Change round 2's claimed total without changing its stitch operations.
        rounds[1]["expected_total"] = 13
        metadata["rounds"] = rounds

        pattern.pattern_json = metadata
        db.commit()

    validation = client.post(
        f"/patterns/{pattern_id}/validate",
        headers=auth,
    )

    assert validation.status_code == 200

    result = validation.json()

    assert result["valid"] is False
    assert result["total_stitches"] == 144

    issue = result["issues"][0]

    assert (
        issue["round"],
        issue["code"],
        issue["stated"],
        issue["computed"],
    ) == (2, "total_mismatch", 13, 12)


def test_cors_allows_both_vite_origins(client):
    for origin in (
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ):
        response = client.options(
            "/projects",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "GET",
                "Access-Control-Request-Headers": "authorization",
            },
        )

        assert response.status_code == 200
        assert response.headers["access-control-allow-origin"] == origin
