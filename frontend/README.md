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

In `.env`:

```
VITE_USE_MOCK=false
VITE_API_URL=http://localhost:8000
```

Nothing else changes. The mock plugs in as an Axios adapter, so the real interceptors, token handling and
API modules run in both modes.

If FastAPI's login uses `OAuth2PasswordRequestForm`, set `VITE_LOGIN_FORMAT=form`. The frontend then sends
`username` and `password` as form data instead of JSON. Remember to enable CORS for `http://localhost:5173`.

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

## What the backend needs to return

The contract fixes the endpoints, not every response body. These are the shapes the frontend expects. If the
backend differs, change `src/lib/normalize.js`. It is the only place that reads these fields.

- **`POST /auth/login`** returns `{ "access_token": "<jwt>", "token_type": "bearer" }`. The token is sent back as
  `Authorization: Bearer <jwt>`. Any `401` outside the auth calls signs the user out.
- **`GET /auth/me`** returns `{ id, email, created_at }`.
- **`GET /projects`** returns an array of `{ id, user_id, yarn_type_id, title, status, created_at }`.
  Optional extras: `pattern_count`.
  `status` is one of `draft`, `in_progress`, `completed`.
- **`GET /projects/{id}`** returns the same fields plus
  `patterns: [{ id, version, is_valid, created_at, title?, round_count? }]`, newest first.
  The project page's version list depends on this.
- **`POST /projects` and `PUT /projects/{id}`** take `{ title, yarn_type_id, status? }`.
- **`POST /projects/{id}/patterns/generate`** takes `{ description }` and returns the new pattern (below).
  Each call creates a new `version`.
- **`GET /patterns/{id}`** returns
  `{ id, project_id, version, is_valid, created_at, raw_json, rounds: [{ id, round_no, instruction, stitch_count }] }`.
  `raw_json` may hold `title`, `summary`, `difficulty`, `materials: { hook, yarn_weight, notions[] }`,
  `abbreviations: { sc: "single crochet" }` and `notes[]`. All of these are optional. If `rounds` is missing, the
  frontend falls back to `raw_json.rounds`.
- **`POST /patterns/{id}/validate`** returns
  `{ is_valid, total_stitches, results: [{ round_no, stated, computed, ok, message }] }`.
  An `errors` / `issues` list of `{ round_no, message }` is also understood.
- **`GET /patterns/{id}/estimate`** returns
  `{ total_stitches, yards_needed, skeins_needed, estimated_cost, yarn: { name, weight, yards_per_skein, price } }`.
- **`GET /yarns`** returns an array of `{ id, name, weight, yards_per_skein, price }`.
- **`GET /tutorials`** and **`GET /tutorials/{id}`** return `{ id, title, level, content, is_saved }`, where
  `is_saved` is for the signed-in user. `level` is `beginner`, `intermediate` or `advanced`. There is no "list saved"
  endpoint in the contract, so the Saved filter uses `is_saved`.
- **Tutorial `content`** is plain text with a tiny markup: `## heading`, `1. numbered`, `- bullet`, blank-line
  paragraphs and `**bold**`. It is never rendered as HTML.
- **Errors**: FastAPI's `{ "detail": "message" }` or the `422` list form. Both are turned into readable sentences.
- **Currency**: prices are shown in `VITE_CURRENCY` (default `INR`).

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
- Hand-off checks run: production build, and a scripted browser run (43 checks) of sign-in, registration, quick
  generate, project create / edit / delete, pattern generation, stitch-count check, round follow-along, yarn estimate,
  tutorial save, 404 pages, phone-width layouts (no sideways scroll at 390px) and a text-contrast audit.
