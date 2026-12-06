# StitchCraft AI: frontend

React (Vite) + Tailwind CSS + React Router + Axios. It follows the REST contract in the project plan and the
seven-table ER diagram (users, yarn_types, tutorials, projects, patterns, pattern_rounds, saved_tutorials).

## Run it

```bash
npm install
cp .env.example .env     # optional: the defaults already work
npm run dev              # http://localhost:5173
npm run build            # production build into dist/
```

### Demo mode (no backend needed)

`VITE_USE_MOCK=true` (the default) answers every API call from a fake backend that runs in the browser and
stores its data in `localStorage`. It implements the whole contract, including a stitch-count validator, so
the team can demo the frontend before the FastAPI backend exists.

- Demo login: `demo@stitchcraft.app` / `crochet123`, or create an account.
- The pattern generator is a rule-based stand-in for the LLM. About one description in three comes back with
  one wrong stitch count on purpose, like a real LLM can, so the "check stitch counts" screen has something to flag.
  Try "A round coaster". Turn this off with `slip: false` in `src/api/mock/generator.js`.
- "Reset demo data" in the footer clears everything.
- The dashboard (`/projects`) has a quick form: describe a pattern, pick a yarn, press "Generate pattern draft". It calls
  `POST /projects` and then `POST /projects/{id}/patterns/generate`, and opens the new pattern. The "New project"
  button still creates an empty project.

### Connect to the real backend

1. Start the backend (see `../backend/README.md`): PostgreSQL, `alembic upgrade head`, `python -m app.seed`,
   `uvicorn app.main:app --reload`.
2. In `frontend/.env` (copy `.env.example`):

```
VITE_USE_MOCK=false
VITE_API_URL=http://localhost:8000
```

3. `npm run dev` and open http://localhost:5173. The backend allows CORS from `localhost:5173` and `127.0.0.1:5173`.

Nothing else changes. The mock plugs in as an Axios adapter, so the real interceptors, token handling and API
modules run in both modes. Sign-in sends form data (`VITE_LOGIN_FORMAT=form`, the default) because the backend uses
FastAPI's `OAuth2PasswordRequestForm`.

## Folder structure

```
src/
  api/          one module per API group (auth, projects, patterns, yarns, tutorials) + client.js
    mock/       the demo backend: db (ER tables), routes (the contract), generator, stitch engine
  components/   shared UI: navbar, buttons, fields, modal, badges, count chips, pattern panels (rounds, checker, estimate, materials)
  context/      AuthContext (JWT session), ToastContext
  hooks/        useAsync, useProgress, usePageTitle
  lib/          config, formatting, error messages, response normalisers
  pages/        Landing, Login, Register, Projects, ProjectDetail, PatternView, Yarns, Tutorials, TutorialDetail
```

## Pages and the endpoints they use

| Page | Route | Endpoints |
| --- | --- | --- |
| Register / Sign in | `/register`, `/login` | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Projects | `/projects` | `GET /projects`, `POST /projects`, `GET /yarns` |
| Project | `/projects/:id` | `GET/PUT/DELETE /projects/{id}`, `POST /projects/{id}/patterns/generate` |
| Pattern | `/patterns/:id` | `GET /patterns/{id}`, `POST /patterns/{id}/validate`, `GET /patterns/{id}/estimate` |
| Yarns | `/yarns` | `GET /yarns` |
| Tutorials | `/tutorials`, `/tutorials/:id` | `GET /tutorials`, `GET /tutorials/{id}`, `POST/DELETE /tutorials/{id}/save` |

## What the backend returns

These are the shapes the real backend (`../backend`) sends. `src/lib/normalize.js` is the only place that reads
pattern, validation and estimate fields, and it understands both these names and the demo backend's.

- **`POST /auth/login`** takes form fields `username` (the email) and `password`, returns `{ access_token, token_type }`.
  The token is sent back as `Authorization: Bearer <jwt>`. Any `401` outside the auth calls signs the user out.
- **`GET /projects`** returns `{ id, title, description, yarn_type_id, status, created_at, pattern_count }`.
  `status` is `draft`, `in_progress` or `completed`. **`GET /projects/{id}`** adds
  `patterns: [{ id, version, total_stitches, is_valid, created_at }]` (the UI sorts them newest first).
- **`POST /projects`, `PUT /projects/{id}`** take `{ title, yarn_type_id, status }`. The project's yarn is used for every
  pattern generated in it and for the estimate.
- **`POST /projects/{id}/patterns/generate`** takes `{ description }` and returns `{ pattern, issues, estimate, notice }`.
- **`GET /patterns/{id}`** returns `{ id, project_id, version, title, difficulty, yarn_weight, hook_size_mm, yarn_type_id,
  total_stitches, est_yards, est_cost, is_valid, created_at, rounds: [{ round_number, instructions, ops, expected_total,
  computed_total }] }`.
- **`POST /patterns/{id}/validate`** returns `{ valid, total_stitches, issues: [{ round, code, message, stated?, computed? }] }`.
- **`GET /patterns/{id}/estimate`** returns `{ total_stitches, yarn_weight, yards_needed, skeins_needed, total_cost, waste_buffer }`.
  `skeins_needed` and `total_cost` are `null` when the project has no yarn.
- **`GET /yarns`** returns `{ id, name, weight, yards_per_skein, price }`. Weights like `dk` and `super_bulky` are shown as
  "DK" and "Super bulky".
- **`GET /tutorials`**, **`GET /tutorials/{id}`** return `{ id, title, content, difficulty, is_saved }`.
- **Errors**: FastAPI's `{ "detail": "message" }` or the `422` list form. Both are turned into readable sentences.
- **Currency**: prices are shown in `VITE_CURRENCY` (default `INR`). The backend's seed prices are plain numbers (3.50,
  4.00 ...), so change either the seed or `VITE_CURRENCY` to match.

## Colours and look

The look follows the dashboard and pattern-viewer reference: a lavender page, a white navbar with pill links, navy
buttons, pastel chips, and green / rose / lilac round rows. All colours live in one place, the CSS variables at the top of
`src/index.css` (space-separated RGB, read by Tailwind in `tailwind.config.js`):

| Token | Colour | Used for |
| --- | --- | --- |
| `ink` | navy `#102B53` | all text, primary buttons, progress bar |
| `paper` | lavender `#CEB5D4` | page background |
| `surface` | white | navbar, cards, form panels |
| `lilac-50 … 200` | pale lilac | hero panels, pending rounds, secondary buttons, "Not checked yet" |
| `tide` | soft blue | status and yarn chips, "Up next", links |
| `moss` | mint green | rounds done / counts that match |
| `clay` | rose | rounds that need fixing |
| `honey` | amber | "Pattern v1" chip, "needs a quick fix" notice |

Buttons: `primary` (navy), `secondary` (lilac), `outline` (white with border), `ghost`, `danger`. Change the tokens and the
whole app follows. Body text is `ink` on lavender or white, and muted text is `ink` at 80%. A scripted check found no text
below WCAG AA contrast on any page.

Fonts are Plus Jakarta Sans and JetBrains Mono, loaded from Google Fonts in `index.html`. Offline, the browser's
default sans-serif is used.

## Notes

- Progress ("mark round done") is stored per pattern in the browser, not on the server, since the ER diagram has
  no table for it.
- Hand-off checks run: production build, and a scripted browser run (43 checks in demo mode, 39 more against the real backend and PostgreSQL) of sign-in, registration, quick
  generate, project create / edit / delete, pattern generation, stitch-count check, round follow-along, yarn estimate,
  tutorial save, 404 pages, phone-width layouts (no sideways scroll at 390px) and a text-contrast audit.
