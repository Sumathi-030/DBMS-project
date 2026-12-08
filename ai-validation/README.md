# StitchCraft AI - AI & validation module (Member 4)

LLM prompt + JSON schema, stitch-count validator, tests, evaluation and report.
Full write-up: [REPORT.md](REPORT.md)

## Run
    python -m venv .venv
    .venv\Scripts\activate            # Windows (source .venv/bin/activate on Mac/Linux)
    python -m pip install -r requirements.txt
    python -m pytest -q               # 42 tests
    python demo.py                    # offline demo, no API key

## Layout
    stitchcraft_ai/   schema, prompts, validator, generator, render, export, api (FastAPI router)
    tests/            unit, property and integration tests
    manual_eval/      evidence of the manual real-LLM evaluation (+ summary.md)
    demo.py           offline demo          evaluate.py   API batch evaluation
    check_pasted.py   check chat output by hand (no API key)

## For teammates
- Backend: `from stitchcraft_ai.api import router` then `app.include_router(router)`  (POST /ai/generate, /ai/validate)
- Database: `to_round_records()` for pattern_rounds, `estimation_inputs()` for the estimator
- Set ANTHROPIC_API_KEY locally for real generation. Never commit keys.
