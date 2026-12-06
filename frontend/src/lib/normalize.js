// The REST contract fixes the endpoints but not every response body, so every
// response goes through one of these functions. If the backend names a field
// differently, this is the only file that needs to change.

export function asList(data) {
  if (Array.isArray(data)) return data;
  return data?.items ?? data?.results ?? data?.data ?? [];
}

function safeParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

export function normalizePattern(p) {
  if (!p) return null;
  const raw = typeof p.raw_json === 'string' ? safeParse(p.raw_json) : p.raw_json || {};
  const sourceRounds =
    Array.isArray(p.rounds) && p.rounds.length ? p.rounds : Array.isArray(raw.rounds) ? raw.rounds : [];

  const rounds = sourceRounds
    .map((r, i) => ({
      id: r.id ?? `round-${i}`,
      round_no: Number(r.round_no ?? r.round ?? i + 1),
      instruction: r.instruction ?? r.text ?? '',
      stitch_count: r.stitch_count == null ? null : Number(r.stitch_count),
    }))
    .sort((a, b) => a.round_no - b.round_no);

  return {
    id: p.id,
    projectId: p.project_id ?? p.projectId,
    version: p.version ?? 1,
    isValid: Boolean(p.is_valid),
    createdAt: p.created_at,
    title: raw.title || p.title || '',
    summary: raw.summary || raw.description || '',
    difficulty: raw.difficulty || '',
    materials: raw.materials || {},
    abbreviations: raw.abbreviations || {},
    notes: Array.isArray(raw.notes) ? raw.notes : [],
    rounds,
    unit: rounds.some((r) => /\bacross\b/i.test(r.instruction)) ? 'Row' : 'Round',
    totalStitches: rounds.reduce((sum, r) => sum + (r.stitch_count || 0), 0),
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
      byRound[no] = {
        round_no: no,
        ok: false,
        stated: e.stated ?? e.stitch_count ?? e.expected ?? null,
        computed: e.computed ?? e.actual ?? null,
        message: e.message || e.detail || `Round ${no} doesn't add up.`,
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
