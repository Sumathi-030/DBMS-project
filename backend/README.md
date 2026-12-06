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
alembic revision --autogenerate -m "initial schema"   # first time only; commit the generated file
alembic upgrade head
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
| GET/POST | /projects | |
| GET/PUT/DELETE | /projects/{id} | owner only; 404 otherwise |
| POST | /projects/{id}/patterns/generate | `{description, yarn_type_id?}` -> pattern + issues + estimate |
| GET | /patterns/{id} | |
| POST | /patterns/{id}/validate | re-checks stored rounds, returns issues with round numbers |
| GET | /patterns/{id}/estimate | optional `?yarn_type_id=` |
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
