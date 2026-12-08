"""End-to-end through FastAPI: HTTP -> router -> LLM(fake) -> validator -> JSON response."""
import json
from fastapi import FastAPI
from fastapi.testclient import TestClient
from stitchcraft_ai.api import router, get_llm_client
from .helpers import FakeLLM, good_dict

def make_client(outputs):
    app = FastAPI(); app.include_router(router)
    app.dependency_overrides[get_llm_client] = lambda: FakeLLM(outputs)
    return TestClient(app)

def test_generate_success():
    c = make_client([json.dumps(good_dict())])
    r = c.post("/ai/generate", json={"description": "a small ball"})
    body = r.json()
    assert r.status_code == 200 and body["success"] and body["attempts"] == 1
    assert body["validation"]["ok"] and len(body["rounds"]) == 6
    assert body["instructions_text"].startswith("Rnd 1: 6 sc in magic ring")

def test_generate_repairs_bad_counts():
    bad = good_dict(); bad["rows"][1]["total_stitches"] = 13
    c = make_client([json.dumps(bad), json.dumps(good_dict())])
    body = c.post("/ai/generate", json={"description": "a small ball"}).json()
    assert body["success"] and body["attempts"] == 2

def test_generate_failure_still_returns_issues_for_ui():
    bad = good_dict(); bad["rows"][1]["total_stitches"] = 13
    c = make_client([json.dumps(bad)])
    body = c.post("/ai/generate", json={"description": "a small ball"}).json()
    assert body["success"] is False
    assert body["validation"]["issues"][0]["code"] == "PRODUCED_MISMATCH"

def test_generate_unparseable_gives_422():
    c = make_client(["I cannot help"])
    r = c.post("/ai/generate", json={"description": "a small ball"})
    assert r.status_code == 422 and r.json()["detail"]["problems"]

def test_generate_rejects_short_description():
    assert make_client(["x"]).post("/ai/generate", json={"description": "a"}).status_code == 422

def test_validate_endpoint_for_user_edited_pattern():
    c = make_client(["unused"])
    d = good_dict(); d["rows"][3]["steps"][0]["count"] = 17      # user edit breaks counts
    body = c.post("/ai/validate", json=d).json()
    codes = {i["code"] for i in body["validation"]["issues"]}
    assert not body["success"] and {"CONSUMED_MISMATCH", "PRODUCED_MISMATCH"} <= codes

def test_validate_endpoint_schema_error_is_422():
    d = good_dict(); d["rows"][0]["steps"][0]["stitch"] = "puff"
    assert make_client(["x"]).post("/ai/validate", json=d).status_code == 422
