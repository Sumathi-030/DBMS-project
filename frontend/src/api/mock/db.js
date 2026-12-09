// In-browser stand-in for the PostgreSQL database. Tables and columns follow the
// ER diagram: users, yarn_types, tutorials, projects, patterns, pattern_rounds,
// saved_tutorials. Data lives in localStorage so it survives a page refresh.
import { yarn_types, tutorials } from './seed';
import { generatePattern } from './generator';

const KEY = 'stitchcraft.mock.db.v1';
let cache = null;

export const DEMO_USER = { email: 'demo@stitchcraft.app', password: 'crochet123' };

// Demo only. Not a real password hash.
export function hashPassword(password) {
  let h = 5381;
  for (let i = 0; i < password.length; i += 1) h = (h * 33) ^ password.charCodeAt(i);
  return `mock$${(h >>> 0).toString(36)}`;
}

export function nextId(db, table) {
  db.seq[table] += 1;
  return db.seq[table];
}

export function createPattern(db, project, description, { slip = true, yarnTypeId } = {}) {
  const yarn = db.yarn_types.find((y) => y.id === Number(yarnTypeId ?? project.yarn_type_id));
  const raw_json = generatePattern(description, { yarnWeight: yarn?.weight, slip });

  const version = db.patterns.filter((p) => p.project_id === project.id).reduce((m, p) => Math.max(m, p.version), 0) + 1;
  const pattern = {
    id: nextId(db, 'patterns'),
    project_id: project.id,
    yarn_type_id: yarn?.id ?? null,
    raw_json,
    version,
    is_valid: false,
    created_at: new Date().toISOString(),
  };
  db.patterns.push(pattern);

  // Rounds are stored separately from the JSON so SQL can sum stitches per pattern.
  raw_json.rounds.forEach((r) => {
    db.pattern_rounds.push({
      id: nextId(db, 'pattern_rounds'),
      pattern_id: pattern.id,
      round_no: r.round_no,
      instruction: r.instruction,
      stitch_count: r.stitch_count,
    });
  });
  return pattern;
}

function fresh() {
  const db = {
    seq: { users: 0, projects: 0, patterns: 0, pattern_rounds: 0 },
    users: [],
    yarn_types: structuredClone(yarn_types),
    tutorials: structuredClone(tutorials),
    projects: [],
    patterns: [],
    pattern_rounds: [],
    saved_tutorials: [],
  };

  const user = {
    id: nextId(db, 'users'),
    username: 'Demo User',
    email: DEMO_USER.email,
    password_hash: hashPassword(DEMO_USER.password),
    created_at: new Date().toISOString(),
  };
  db.users.push(user);

  const project = {
    id: nextId(db, 'projects'),
    user_id: user.id,
    yarn_type_id: 1,
    title: 'Tiny garden friend',
    status: 'in_progress',
    created_at: new Date().toISOString(),
  };
  db.projects.push(project);
  createPattern(db, project, 'A small amigurumi ball for the body', { slip: false });
  db.saved_tutorials.push({ user_id: user.id, tutorial_id: 2 });
  return db;
}

export function getDb() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) cache = JSON.parse(raw);
  } catch {
    /* fall through to a fresh database */
  }
  if (!cache) {
    cache = fresh();
    commit();
  }
  return cache;
}

export function commit() {
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* storage unavailable: data lasts for this visit only */
  }
}

export function resetMockData() {
  cache = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
