// The REST contract, implemented against the in-browser database.
// Every route here maps to one line of the API contract.
import { commit, createPattern, getDb, hashPassword, nextId } from './db';
import { validateRounds } from './stitchEngine';

class HttpError extends Error {
  constructor(status, detail) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

// ---- tokens (demo only) --------------------------------------------------

const makeToken = (user) => `mock.${btoa(JSON.stringify({ sub: user.id, exp: Date.now() + 86400000 }))}.sig`;

function userFromHeaders(headers) {
  const header = headers?.get ? headers.get('Authorization') : headers?.Authorization;
  const token = String(header || '').replace(/^Bearer\s+/i, '');
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (payload.exp < Date.now()) throw new Error('expired');
    const user = getDb().users.find((u) => u.id === payload.sub);
    if (user) return user;
  } catch {
    /* fall through */
  }
  throw new HttpError(401, 'Not authenticated');
}

const publicUser = (u) => ({ id: u.id, username: u.username, email: u.email, created_at: u.created_at });

// ---- helpers ---------------------------------------------------------------

function ownedProject(db, user, id) {
  const project = db.projects.find((p) => p.id === Number(id) && p.user_id === user.id);
  if (!project) throw new HttpError(404, 'Project not found');
  return project;
}

function ownedPattern(db, user, id) {
  const pattern = db.patterns.find((p) => p.id === Number(id));
  if (!pattern) throw new HttpError(404, 'Pattern not found');
  ownedProject(db, user, pattern.project_id);
  return pattern;
}

const roundsOf = (db, patternId) =>
  db.pattern_rounds.filter((r) => r.pattern_id === patternId).sort((a, b) => a.round_no - b.round_no);

const patternOut = (db, p) => ({ ...p, rounds: roundsOf(db, p.id) });

function projectOut(db, p, { withPatterns = false } = {}) {
  const patterns = db.patterns.filter((x) => x.project_id === p.id).sort((a, b) => b.version - a.version);
  const out = {
    ...p,
    pattern_count: patterns.length,
    latest_pattern_id: patterns[0]?.id ?? null,
  };
  if (withPatterns) {
    out.patterns = patterns.map((x) => ({
      id: x.id,
      version: x.version,
      is_valid: x.is_valid,
      created_at: x.created_at,
      title: x.raw_json?.title,
      round_count: db.pattern_rounds.filter((r) => r.pattern_id === x.id).length,
    }));
  }
  return out;
}

const STATUSES = ['draft', 'in_progress', 'completed'];

function readProjectFields(body, db, { partial }) {
  const out = {};
  if (!partial || body.title !== undefined) {
    const title = String(body.title ?? '').trim();
    if (!title) throw new HttpError(422, 'title: Enter a title for the project.');
    if (title.length > 120) throw new HttpError(422, 'title: Keep the title under 120 characters.');
    out.title = title;
  }
  if (body.yarn_type_id !== undefined) {
    const yarn = db.yarn_types.find((y) => y.id === Number(body.yarn_type_id));
    if (!yarn) throw new HttpError(422, 'yarn_type_id: Choose a yarn.');
    out.yarn_type_id = yarn.id;
  }
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) throw new HttpError(422, `status: Use one of ${STATUSES.join(', ')}.`);
    out.status = body.status;
  }
  return out;
}

const WEIGHT_FACTOR = { lace: 0.5, fingering: 0.6, sport: 0.8, dk: 1, worsted: 1.2, bulky: 1.6 };

// ---- route table -----------------------------------------------------------

const routes = [];
const route = (method, path, handler, { auth = true } = {}) => {
  routes.push({
    method,
    auth,
    re: new RegExp(`^${path.replace(/:(\w+)/g, '(?<$1>[^/]+)')}/?$`),
    handler,
  });
};

// Auth
route(
  'POST',
  '/auth/register',
  ({ body, db }) => {
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(422, 'email: Enter a valid email address.');
    const username = String(body.username ?? '').trim();
    if (!username || username.length > 50) throw new HttpError(422, 'username: Enter a username of at most 50 characters.');
    if (password.length < 8) throw new HttpError(422, 'password: Use at least 8 characters.');
    if (db.users.some((u) => u.email === email)) throw new HttpError(409, 'An account with this email already exists.');
    const user = {
      id: nextId(db, 'users'),
      username,
      email,
      password_hash: hashPassword(password),
      created_at: new Date().toISOString(),
    };
    db.users.push(user);
    return [201, publicUser(user)];
  },
  { auth: false },
);

route(
  'POST',
  '/auth/login',
  ({ body, db }) => {
    const email = String(body.email ?? body.username ?? '').trim().toLowerCase();
    const user = db.users.find((u) => u.email === email);
    if (!user || user.password_hash !== hashPassword(String(body.password ?? ''))) {
      throw new HttpError(401, 'Incorrect email or password.');
    }
    return [200, { access_token: makeToken(user), token_type: 'bearer' }];
  },
  { auth: false },
);

route('GET', '/auth/me', ({ user }) => [200, publicUser(user)]);

// Projects
route('GET', '/projects', ({ db, user }) => [
  200,
  db.projects
    .filter((p) => p.user_id === user.id)
    .sort((a, b) => b.id - a.id)
    .map((p) => projectOut(db, p)),
]);

route('POST', '/projects', ({ body, db, user }) => {
  const fields = readProjectFields(body, db, { partial: false });
  const project = {
    id: nextId(db, 'projects'),
    user_id: user.id,
    status: 'draft',
    ...fields,
    created_at: new Date().toISOString(),
  };
  db.projects.push(project);
  return [201, projectOut(db, project, { withPatterns: true })];
});

route('GET', '/projects/:id', ({ params, db, user }) => [
  200,
  projectOut(db, ownedProject(db, user, params.id), { withPatterns: true }),
]);

route('PUT', '/projects/:id', ({ params, body, db, user }) => {
  const project = ownedProject(db, user, params.id);
  Object.assign(project, readProjectFields(body, db, { partial: true }));
  return [200, projectOut(db, project, { withPatterns: true })];
});

// ON DELETE CASCADE: project -> patterns -> pattern_rounds
route('DELETE', '/projects/:id', ({ params, db, user }) => {
  const project = ownedProject(db, user, params.id);
  const patternIds = db.patterns.filter((p) => p.project_id === project.id).map((p) => p.id);
  db.pattern_rounds = db.pattern_rounds.filter((r) => !patternIds.includes(r.pattern_id));
  db.patterns = db.patterns.filter((p) => p.project_id !== project.id);
  db.projects = db.projects.filter((p) => p.id !== project.id);
  return [204, null];
});

// Patterns
route('POST', '/projects/:id/patterns/generate', ({ params, body, db, user }) => {
  const project = ownedProject(db, user, params.id);
  const description = String(body.description ?? '').trim();
  if (description.length < 10) {
    throw new HttpError(422, 'description: Describe what you want to make in at least 10 characters.');
  }
  const pattern = createPattern(db, project, description, { yarnTypeId: body.yarn_type_id });
  if (project.status === 'draft') project.status = 'in_progress';
  return [201, patternOut(db, pattern)];
});

route('GET', '/patterns/:id', ({ params, db, user }) => [200, patternOut(db, ownedPattern(db, user, params.id))]);

route('POST', '/patterns/:id/validate', ({ params, db, user }) => {
  const pattern = ownedPattern(db, user, params.id);
  const report = validateRounds(roundsOf(db, pattern.id));
  pattern.is_valid = report.isValid;
  return [
    200,
    {
      pattern_id: pattern.id,
      is_valid: report.isValid,
      total_stitches: report.totalStitches,
      results: report.results,
    },
  ];
});

route('GET', '/patterns/:id/estimate', ({ params, db, user }) => {
  const pattern = ownedPattern(db, user, params.id);
  const project = ownedProject(db, user, pattern.project_id);
  const yarn = db.yarn_types.find((y) => y.id === Number(pattern.yarn_type_id ?? project.yarn_type_id));
  if (!yarn) throw new HttpError(422, 'This project has no yarn selected.');

  const total = roundsOf(db, pattern.id).reduce((sum, r) => sum + (r.stitch_count || 0), 0);
  const factor = WEIGHT_FACTOR[String(yarn.weight).toLowerCase()] ?? 1;
  const yards = Math.ceil(total * 0.11 * factor);
  const skeins = Math.max(1, Math.ceil(yards / yarn.yards_per_skein));
  return [
    200,
    {
      pattern_id: pattern.id,
      total_stitches: total,
      yards_needed: yards,
      skeins_needed: skeins,
      estimated_cost: skeins * yarn.price,
      yarn,
    },
  ];
});

// Yarn
route('GET', '/yarns', ({ db }) => [200, db.yarn_types]);

// Tutorials
const tutorialOut = (db, user, t) => ({
  ...t,
  is_saved: db.saved_tutorials.some((s) => s.user_id === user.id && s.tutorial_id === t.id),
});

function findTutorial(db, id) {
  const tutorial = db.tutorials.find((t) => t.id === Number(id));
  if (!tutorial) throw new HttpError(404, 'Tutorial not found');
  return tutorial;
}

route('GET', '/tutorials', ({ db, user }) => [200, db.tutorials.map((t) => tutorialOut(db, user, t))]);

route('GET', '/tutorials/:id', ({ params, db, user }) => [
  200,
  tutorialOut(db, user, findTutorial(db, params.id)),
]);

// saved_tutorials has a composite primary key (user_id, tutorial_id), so saving twice is a no-op.
route('POST', '/tutorials/:id/save', ({ params, db, user }) => {
  const tutorial = findTutorial(db, params.id);
  const exists = db.saved_tutorials.some((s) => s.user_id === user.id && s.tutorial_id === tutorial.id);
  if (!exists) db.saved_tutorials.push({ user_id: user.id, tutorial_id: tutorial.id });
  return [200, { tutorial_id: tutorial.id, is_saved: true }];
});

route('DELETE', '/tutorials/:id/save', ({ params, db, user }) => {
  const tutorial = findTutorial(db, params.id);
  db.saved_tutorials = db.saved_tutorials.filter((s) => !(s.user_id === user.id && s.tutorial_id === tutorial.id));
  return [204, null];
});

// ---- dispatcher ------------------------------------------------------------

export function dispatch({ method, url, body, headers }) {
  const db = getDb();
  try {
    const match = routes.find((r) => r.method === method && r.re.test(url));
    if (!match) throw new HttpError(404, 'Not found');
    const user = match.auth ? userFromHeaders(headers) : null;
    const params = url.match(match.re).groups || {};
    const [status, data] = match.handler({ params, body: body || {}, db, user });
    commit();
    return { status, data };
  } catch (err) {
    if (err instanceof HttpError) return { status: err.status, data: { detail: err.detail } };
    console.error('[mock backend]', err);
    return { status: 500, data: { detail: 'Mock backend error.' } };
  }
}
