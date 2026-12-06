# StitchCraft AI: Backend

FastAPI + PostgreSQL backend following the project plan (auth, projects, AI pattern generation,
stitch-count validator, yarn/cost estimator, tutorials).

## Structure

```
backend/
  app/
    main.py              FastAPI app, CORS, error handler
    database.py          engine, session, Base
    seed.py              yarn types + tutorials (python -m app.seed)
    core/                config (.env), JWT + bcrypt
    models/              users, projects, patterns, pattern_rounds, yarn_types, tutorials, saved_tutorials
    schemas/             Pydantic models (pattern.py holds the strict LLM JSON schema)
    api/
      deps.py            get_current_user, ownership checks, per-user rate limiter
      routes/            auth, projects, patterns, catalog (yarns + tutorials)
    services/
      ai_service.py      LLM call + retry loop (the only place the LLM is called)
      validator.py       stitch-count rules, pure Python
      estimator.py       yarn + cost formulas, pure Python
      pattern_service.py saves a pattern, its rounds, and the estimate
      samples.py         known-good pattern used by the mock AI and tests
  alembic/               migrations
  tests/                 validator, estimator, AI retry, API tests
```

## Run it

```bash
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                  # then edit JWT_SECRET etc.

docker compose up -d db                               # PostgreSQL (or use your own)
alembic upgrade head                                  # the initial migration is committed in alembic/versions
python -m app.seed
uvicorn app.main:app --reload
```

Swagger UI: http://localhost:8000/docs (use the Authorize button; username = your email).

`AI_PROVIDER=mock` (default) returns a fixed valid pattern so everyone can work without an API key.
Set `AI_PROVIDER=anthropic` and `ANTHROPIC_API_KEY=...` for the real LLM.

## Tests

```bash
pytest
```
Tests use a throwaway SQLite file and the mock AI, so no Postgres or API key is needed.

## API contract (as agreed in the plan)

| Method | Path | Notes |
|---|---|---|
| POST | /auth/register | email + password (8-72 chars) |
| POST | /auth/login | form-encoded `username` (email) + `password`; returns JWT |
| GET | /auth/me | |
| GET/POST | /projects | create takes `{title, yarn_type_id?, status?, description?}`; list items carry `status`, `yarn_type_id`, `pattern_count` |
| GET/PUT/DELETE | /projects/{id} | owner only; 404 otherwise. `status` is `draft`, `in_progress` or `completed` |
| POST | /projects/{id}/patterns/generate | `{description, yarn_type_id?}` -> pattern + issues + estimate. The yarn defaults to the project's |
| GET | /patterns/{id} | |
| POST | /patterns/{id}/validate | re-checks stored rounds, returns issues with round numbers |
| GET | /patterns/{id}/estimate | yarn: `?yarn_type_id=`, else the project's current yarn, else the yarn the pattern was made with |
| GET | /yarns | |
| GET | /tutorials | optional `?saved_only=true` (addition to the contract) |
| GET | /tutorials/{id} | |
| POST/DELETE | /tutorials/{id}/save | idempotent, 204 |

## Design notes

- `pattern_rounds` is the source of truth; `patterns.pattern_json` is the snapshot as the AI returned it.
- Each generate call creates a new pattern version (`UNIQUE (project_id, version)`).
- Generate flow: LLM -> JSON -> Pydantic -> validator. On failure the errors go back to the LLM
  (`AI_MAX_RETRIES`); if it still fails, the pattern is returned with `issues` so the UI can show warnings.
- Estimator: `yards = stitches x yards_per_stitch(weight) x (1 + waste)`, skeins rounded up.
  The per-stitch table in `estimator.py` is an assumption, so document it in the report.
- Known limit: the validator assumes patterns worked in the round (amigurumi). Flat, chain-based
  pieces do not follow the "consume previous round" rule.

## Connecting the frontend

Run the API on port 8000 and set `VITE_USE_MOCK=false` in `frontend/.env`. CORS allows `http://localhost:5173` and
`http://127.0.0.1:5173`; to add more, set `CORS_ORIGINS='["http://localhost:5173","https://your-site.example"]'` in `.env`
(a JSON list). Login is form-encoded, which the frontend sends by default.

## Changes after the first review

Found by running the delivered code against PostgreSQL and the real frontend:

- `projects` now has `yarn_type_id` and `status` (as in the ER diagram). Before, the yarn the user picked was silently dropped,
  so every estimate had `skeins_needed: null` and `total_cost: null`, and a project's status could not be saved.
- Generate and estimate use the project's yarn when none is sent.
- Unknown `yarn_type_id` on projects returns 404 instead of a database foreign-key error.
- Patterns and pattern summaries include `is_valid`; validation returns `total_stitches`, and `total_mismatch` issues carry
  `stated` and `computed`.
- Project list includes `pattern_count`.
- The initial Alembic migration (`0001`) is committed; tested up, down and up again on PostgreSQL 16.
- CORS also allows `127.0.0.1:5173`; a warning is logged if `JWT_SECRET` is still the placeholder.
- Replaced the deprecated `HTTP_422_UNPROCESSABLE_ENTITY` constant; tests use a long JWT secret (no key-length warning).
- 7 new tests (31 in total).

Open points for the team: seed prices (3.50, 4.00 ...) have no currency, and the mock AI provider returns the same
"Little Ball" pattern for every description (use `AI_PROVIDER=anthropic` for real patterns).
