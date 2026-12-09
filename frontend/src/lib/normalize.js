// The REST contract fixes the endpoints but not every response body, so every
// response goes through one of these functions. If the backend names a field
// differently, this is the only file that needs to change.

import { capitalize, formatWeight } from './format';

export function asList(data) {
  if (Array.isArray(data)) return data;
  return data?.items ?? data?.results ?? data?.data ?? [];
}

export function normalizeProject(project) {
  if (!project) return project;
  return {
    ...project,
    title: project.title ?? project.project_name ?? '',
    project_name: project.project_name ?? project.title ?? '',
    yarn_type_id: project.yarn_type_id == null ? null : String(project.yarn_type_id),
  };
}

export function normalizeYarn(yarn) {
  if (!yarn) return yarn;
  return {
    ...yarn,
    id: String(yarn.id),
    name: yarn.name ?? yarn.yarn_name ?? '',
    weight: yarn.weight ?? yarn.yarn_weight ?? '',
    price: yarn.price ?? yarn.price_per_skein ?? null,
  };
}

function safeParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

// Names for the stitch codes the backend sends in each round's `ops`, used when the pattern has no glossary.
const STITCH_NAMES = {
  mr: ['mr', 'magic ring'],
  sc: ['sc', 'single crochet'],
  hdc: ['hdc', 'half double crochet'],
  dc: ['dc', 'double crochet'],
  inc: ['inc', 'increase: 2 sc in the same stitch'],
  dec: ['dec', 'decrease: 2 stitches worked together'],
  ch: ['ch', 'chain'],
  sl_st: ['sl st', 'slip stitch'],
};

function glossaryFrom(rounds) {
  const out = {};
  for (const r of rounds) {
    for (const op of r.ops || []) {
      const name = STITCH_NAMES[op.type];
      if (name) out[name[0]] = name[1];
    }
  }
  return out;
}

// The backend ends each instruction with its stitch count, "(sc, inc) x 6 (18)". The count is shown as a chip, so drop it from the text.
function withoutTrailingCount(text, count) {
  return count == null ? text : text.replace(new RegExp(`\\s*\\(${count}\\)\\s*$`), '');
}

export function normalizePattern(p) {
  if (!p) return null;
  const raw = typeof p.raw_json === 'string' ? safeParse(p.raw_json) : p.raw_json || {};
  const sourceRounds =
    Array.isArray(p.rounds) && p.rounds.length ? p.rounds : Array.isArray(raw.rounds) ? raw.rounds : [];

  const rounds = sourceRounds
    .map((r, i) => {
      const count = r.stitch_count ?? r.expected_total;
      const stitch_count = count == null ? null : Number(count);
      return {
        id: r.id ?? `round-${i}`,
        round_no: Number(r.round_no ?? r.round_number ?? r.round ?? i + 1),
        instruction: withoutTrailingCount(r.instruction ?? r.instructions ?? r.text ?? '', stitch_count),
        stitch_count,
        ops: r.ops ?? [],
      };
    })
    .sort((a, b) => a.round_no - b.round_no);

  const ownMaterials = raw.materials && Object.keys(raw.materials).length ? raw.materials : null;
  const materials =
    ownMaterials ||
    Object.fromEntries(
      [
        p.hook_size_mm ? ['hook', `${p.hook_size_mm} mm`] : null,
        p.yarn_weight ? ['yarn_weight', formatWeight(p.yarn_weight)] : null,
      ].filter(Boolean),
    );
  const ownGlossary = raw.abbreviations && Object.keys(raw.abbreviations).length ? raw.abbreviations : null;

  return {
    id: p.id,
    projectId: p.project_id ?? p.projectId,
    yarnTypeId: p.yarn_type_id ?? null,
    version: p.version ?? 1,
    isValid: Boolean(p.is_valid),
    createdAt: p.created_at,
    title: raw.title || p.title || '',
    summary: raw.summary || raw.description || '',
    difficulty: capitalize(raw.difficulty || p.difficulty || ''),
    materials,
    abbreviations: ownGlossary || glossaryFrom(rounds),
    notes: Array.isArray(raw.notes) ? raw.notes : [],
    rounds,
    unit: rounds.some((r) => /\bacross\b/i.test(r.instruction)) ? 'Row' : 'Round',
    totalStitches: p.total_stitches ?? rounds.reduce((sum, r) => sum + (r.stitch_count || 0), 0),
  };
}

export function normalizeValidation(v) {
  if (!v) return null;
  const byRound = {};

  const list = v.results ?? v.rounds ?? v.checks;
  if (Array.isArray(list)) {
    for (const r of list) {
      const no = Number(r.round_no ?? r.round);
      const stated = r.stated ?? r.stitch_count ?? r.expected ?? null;
      const computed = r.computed ?? r.actual ?? null;
      const ok = r.ok ?? r.is_valid ?? r.valid ?? (stated != null && computed != null ? stated === computed : true);
      byRound[no] = {
        round_no: no,
        ok: Boolean(ok),
        stated,
        computed,
        message:
          r.message ||
          (ok || computed == null ? '' : `Round ${no} says ${stated} stitches, but its instruction makes ${computed}.`),
      };
    }
  }

  const issues = v.errors ?? v.issues;
  if (Array.isArray(issues)) {
    for (const e of issues) {
      const no = Number(e.round_no ?? e.round);
      const message = e.message || e.detail || `Round ${no} doesn't add up.`;
      const earlier = byRound[no];
      byRound[no] = {
        round_no: no,
        ok: false,
        stated: e.stated ?? e.stitch_count ?? e.expected ?? earlier?.stated ?? null,
        computed: e.computed ?? e.actual ?? earlier?.computed ?? null,
        // A round can break two rules at once (wrong claimed total and wrong stitches used). Show both.
        message: earlier && !earlier.ok && earlier.message !== message ? `${earlier.message} ${message}` : message,
      };
    }
  }

  const problems = Object.values(byRound)
    .filter((r) => !r.ok)
    .sort((a, b) => a.round_no - b.round_no);

  return {
    isValid: v.is_valid ?? v.valid ?? problems.length === 0,
    totalStitches: v.total_stitches ?? null,
    byRound,
    problems,
  };
}

export function normalizeEstimate(e) {
  if (!e) return null;
  return {
    totalStitches: e.total_stitches ?? e.stitches ?? null,
    yards: e.yards_needed ?? e.total_yards ?? e.yards ?? null,
    skeins: e.skeins_needed ?? e.skeins ?? null,
    cost: e.estimated_cost ?? e.total_cost ?? e.cost ?? null,
    yarn: e.yarn ?? e.yarn_type ?? null,
  };
}

export function normalizeStatus(status) {
  return String(status || 'draft').toLowerCase().replace(/[\s-]+/g, '_');
}
