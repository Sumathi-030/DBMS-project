# StitchCraft AI: AI & Validation Module (Final Report)

**Member 4 - AI and validation:** LLM prompt and JSON schema, stitch-count validator, unit tests, integration testing, final report.
**Stack:** Python, Pydantic (schema and validation), FastAPI (router), pytest. Matches the team stack (React/Vite, FastAPI, SQLAlchemy/Alembic, PostgreSQL, JWT).

## 1. Objective
Turn a text description into a structured crochet pattern and verify its stitch counts before the user sees it.
LLMs are creative but unreliable at counting, so: **the LLM proposes, plain Python rules verify, and errors are fed back to the LLM to repair.** This is the part of the project that is deterministic and demonstrable.

## 2. Scope (from the revised team plan)
| Feature | In my module |
|---|---|
| Text to pattern draft (Medium) | Yes: prompt + schema + generator |
| Step-by-step instructions (Easy) | Yes: rendered from the JSON (`render.py`) |
| Stitch-count error checker (Medium) | Yes: `validator.py` |
| Yarn and cost estimate (Member 3) | Provides `estimation_inputs()` (total stitches, hook, yarn weight) |
| Image analysis (stretch goal) | Hook only: optional `image_notes` text added to the prompt |
| Marketplace | Dropped by the team |

## 3. Architecture
```
React form ─► FastAPI POST /ai/generate ─► prompt ─► LLM (Claude API)
                                                      │ raw text
                      extract_json ─► Pydantic schema ─► stitch-count validator
                                              │ fail          │ errors
                                              └──── repair prompt (max 3 attempts) ◄┘
                                                      │ ok
              rendered text + round records + estimation inputs + validation report
                                                      ▼
                  Member 3: patterns (JSON + version), pattern_rounds, estimator
```
| File | Purpose |
|---|---|
| `schema.py` | `Pattern`, `Row`, `Step` models; JSON Schema via `Pattern.model_json_schema()` |
| `prompts.py` | System prompt (rules + embedded schema + verified example), repair prompt |
| `validator.py` | Stitch-count rules, `Issue`, `ValidationReport` |
| `generator.py` | Parse, schema check, validate, repair loop; `AnthropicClient` |
| `render.py` | Structure to text, e.g. `Rnd 3: (sc, inc) x 6 [18]` |
| `export.py` | `to_round_records()` for `pattern_rounds`; `estimation_inputs()` for the estimator |
| `api.py` | FastAPI router: `/ai/generate`, `/ai/validate` |

## 4. JSON schema design
Metadata (title, difficulty, project type, yarn weight, hook size, materials, `schema_version`) plus a list of `rows`.
A row has `number`, `kind` (foundation / round / row), `starts_in_ring`, `steps` and `total_stitches`.
A `Step` is a stitch run `{stitch, count}` or a repeat group `{repeat, steps}`, so `(sc, inc) x 6` is exact. Stitch codes are a closed enum: `ch, sl_st, sc, hdc, dc, tr, inc, dec`.
**Key decision:** instruction text is rendered *from* the structure, never written by the LLM, so text and counts cannot disagree.

**Mapping to Member 3's tables**
| Database | Source |
|---|---|
| `patterns` (JSON + version) | `pattern.model_dump()` and `schema_version` |
| `pattern_rounds` | `to_round_records()`: `round_number`, `kind`, `instruction_text`, `stitch_count`, `steps` |
| estimator input | `estimation_inputs()`: `total_stitches_worked`, `round_count`, `hook_size_mm`, `yarn_weight` |

## 5. Prompt design
- Role plus "return one JSON object only".
- Full JSON Schema embedded (constrains field names and enums).
- Explicit stitch arithmetic (inc = 1->2, dec = 2->1) and "do the arithmetic before answering".
- One verified worked example (few-shot).
- Refusal path `{"error":"not_crochet"}`.
- Repair prompt lists each validator error with a concrete fix (e.g. "set total_stitches to 18").

## 6. Stitch-count validator
Each stitch consumes *c* stitches of the previous row and produces *p*: sc/hdc/dc/tr/sl st 1->1, inc 1->2, dec 2->1, ch 0->0 (0->1 in a foundation row). Groups are multiplied by their repeat.
| Rule | Code |
|---|---|
| consumed == produced by previous row | `CONSUMED_MISMATCH` |
| produced == claimed `total_stitches` | `PRODUCED_MISMATCH` |
| rows numbered 1..N | `ROW_NUMBER` |
| foundation first and chains only; first row has a ring/foundation | `FOUNDATION_NOT_FIRST`, `FOUNDATION_ONLY_CHAIN`, `NO_BASE` |
| row not empty | `EMPTY_ROW` |
| warnings: odd hook size, amigurumi left open | `HOOK_SIZE_RANGE`, `OPEN_END` |

Example from the plan: a magic ring of 6 sc followed by an increase round must give 12; `Rnd 3: (sc, inc) x 6` consumes (1+1)x6 = 12 and produces (1+2)x6 = 18.
The next row is checked against the *computed* count, so one mistake gives one error rather than a cascade.
**Limitations:** chain spaces, lace, skipped stitches, colour changes and loop-specific stitches are not modelled. A correct count does not prove the item looks right, so generated patterns still need real test-crocheting.

## 7. API contract (for Members 1-3)
- `POST /ai/generate` body `{description, image_notes?}` returns `{success, attempts, pattern, instructions_text, rounds[], estimation_inputs, validation{ok, computed_totals, issues[]}}`. HTTP 422 if no usable pattern at all.
- `POST /ai/validate` body `<Pattern JSON>` returns the same shape. Use it when the user edits a pattern in the UI. A schema-invalid body gives 422.
- When `success` is false the pattern and issues are still returned so the UI can highlight the bad row.

## 8. Testing (42 tests, all passing: `python -m pytest -q`)
**Unit (28):** every stitch type, nested repeats, foundation chains, each error code, no-cascade, suggestion accuracy, warnings; schema rejections (bad stitch, empty step, repeat on a stitch run, missing field, empty rows); renderer output; DB record mapping; estimator inputs; the manual-check helper (fenced JSON, bad JSON, schema error, file naming).
**Property tests (2, counted above):** 300 random valid patterns must all pass; 300 patterns with one corrupted stitch count must all be flagged.
**Integration (14):** a `FakeLLM` keeps tests deterministic and free.
- Pipeline: first-try success, markdown-fenced JSON, repair after a count error (checks the feedback sent to the model), recovery from non-JSON then a schema error, give-up after max attempts, off-topic refusal, image notes reach the prompt.
- HTTP through FastAPI: generate success, repair, failure that still returns issues, unparseable output (422), short description (422), validate endpoint on an edited pattern, schema error (422).

## 9. Evaluation with a real LLM (manual, no API key)
No API key was available, so a chat model was used by hand. For each prompt, the system prompt from `prompts.py` was pasted into a new chat, the JSON reply was saved to `manual_eval/NN.json`, and `check_pasted.py` ran the real parser, schema and validator on it. Failed replies got the validator's feedback message (saved as `NN.repair.md`) and the corrected reply was saved as `NN_2.json`. The raw replies are in the `manual_eval/` folder as evidence.

| Prompt | Item | Attempts | First attempt | Final |
|---|---|---|---|---|
| 01 | small amigurumi ball | 1 | pass | pass |
| 02 | round coaster, 10 cm | 1 | pass | pass |
| 03 | flat rectangular dishcloth | 1 | pass | pass |
| 04 | granny-style square, 15 cm | 2 | count_errors | pass |
| 05 | amigurumi mushroom | 1 | pass | pass |
| 06 | bookmark | 1 | pass | pass |

**Summary:** 5/6 passed on the first attempt (83%); 6/6 after one correction round; average 1.17 attempts.

**The one failure (prompt 04).** Rows 2-16 each had steps that produce 15 stitches while the row claimed 30, and row 2 also consumed 15 stitches against a previous row of 30. A uniform factor of two on every row is consistent with the model counting chain stitches that the validator treats as uncounted inside a row (the granny-square style, stitch + chain space), rather than with random arithmetic slips. This explanation was inferred from the error pattern, not confirmed by inspecting the raw JSON. After the validator's feedback was returned to the model, the second reply passed.

**Caveats.** The sample is small (6 prompts, one chat model, not the API model named in `generator.py`), so these results indicate that the approach works but do not establish a pass rate. Prompt 01 closely matches the worked example in the prompt, so it is weak evidence. Replies were copied by hand, so the automatic retry loop itself was verified by the integration tests with a simulated LLM, not live.

## 10. Limitations and future work
- Chain spaces, lace, skipped stitches, colour changes and loop-specific stitches are not modelled; patterns using them (such as granny squares) can be flagged even when they are internally consistent. Future work: a `counts_as_stitch` flag for chains and chain-space support.
- A passing validator proves arithmetic consistency only, not that the item looks right or is comfortable to make. **A physical test crochet had not been carried out at the time of writing**; patterns must be test-crocheted before being published to users.
- Evaluation with the live API on a larger prompt set (for example 15-20 prompts) is future work; `evaluate.py` is included for this.

## 11. Timeline fit
Week 2: prompt + schema + AI call returning JSON. Week 3: validator, estimator hand-off, connect to APIs. Week 4: tests, bug fixes. Week 5: report and demo (`python demo.py` shows a bad LLM answer being caught and repaired offline).

## 12. Conclusion
The module combines a schema-constrained LLM, deterministic rule checking and an automatic repair loop behind a small, tested FastAPI interface, and it hands clean data to the database and estimator parts of the project.
